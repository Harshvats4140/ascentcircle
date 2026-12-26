/**
 * Batch User Update Script — The Ascent Circle
 * ================================================
 * 1. Diagnoses users with missing/null role (shows breakdown)
 * 2. Sets role = 'user' for all users without a role
 * 3. Promotes batch years: 1st→2nd, 2nd→3rd, 3rd→4th
 * 4. 4th year users get year set to '4' + a flag `batchPromotion2025: 'graduated'`
 *
 * Run with: node scripts/batch-promote-users.js
 * Use --dry-run to preview changes without applying them
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const SUPABASE_URL   = process.env.SUPABASE_URL;
const SERVICE_KEY    = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('❌ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

const DRY_RUN = process.argv.includes('--dry-run');

// ─── Year mappings ───────────────────────────────────────────────────
// All variants users may have stored for "1st year", etc.
const YEAR_MAP = {
  // String variants → next year string
  '1': '2', '1st': '2', '1st Year': '2', '1st year': '2', 'First': '2', 'first': '2',
  '2': '3', '2nd': '3', '2nd Year': '3', '2nd year': '3', 'Second': '3', 'second': '3',
  '3': '4', '3rd': '4', '3rd Year': '4', '3rd year': '4', 'Third': '4', 'third': '4',
  // 4th year → mark as graduated (keep as '4', add flag)
  '4': 'GRADUATED', '4th': 'GRADUATED', '4th Year': 'GRADUATED', '4th year': 'GRADUATED', 'Fourth': 'GRADUATED', 'fourth': 'GRADUATED',
};

async function fetchAllUsers() {
  let all = [];
  let from = 0;
  const PAGE = 1000;
  while (true) {
    const { data, error } = await supabase
      .from('users')
      .select('id, name, email, role, year')
      .range(from, from + PAGE - 1);
    if (error) throw error;
    all = all.concat(data || []);
    if (!data || data.length < PAGE) break;
    from += PAGE;
  }
  return all;
}

async function main() {
  console.log(`\n${'═'.repeat(60)}`);
  console.log('  Ascent Circle — Batch User Promotion Script');
  console.log(`  Mode: ${DRY_RUN ? '🔍 DRY RUN (no changes)' : '⚡ LIVE (writing to DB)'}`);
  console.log(`${'═'.repeat(60)}\n`);

  console.log('📥 Fetching all users...');
  const users = await fetchAllUsers();
  console.log(`   Found ${users.length} total users.\n`);

  // ── 1. Diagnose role breakdown ──────────────────────────────────────
  const roleCounts = {};
  users.forEach(u => {
    const r = (u.role || '').trim() || '(empty/null)';
    roleCounts[r] = (roleCounts[r] || 0) + 1;
  });
  console.log('📊 Current Role Breakdown:');
  Object.entries(roleCounts).sort((a, b) => b[1] - a[1]).forEach(([r, c]) => {
    console.log(`   ${r.padEnd(20)} : ${c}`);
  });
  console.log();

  // ── 2. Diagnose year breakdown ───────────────────────────────────────
  const yearCounts = {};
  users.forEach(u => {
    const y = (u.year || '').trim() || '(empty/null)';
    yearCounts[y] = (yearCounts[y] || 0) + 1;
  });
  console.log('📊 Current Year Breakdown:');
  Object.entries(yearCounts).sort((a, b) => b[1] - a[1]).forEach(([y, c]) => {
    console.log(`   ${String(y).padEnd(20)} : ${c}`);
  });
  console.log();

  // ── 3. Build update batches ──────────────────────────────────────────
  const toFixRole    = [];  // role is null/empty → set to 'user'
  const toPromote    = [];  // year gets bumped
  const toGraduate   = [];  // 4th year → graduated
  const unknownYear  = [];  // year value not in map

  users.forEach(u => {
    const role = (u.role || '').trim();
    const year = (u.year || '').trim();

    // Role fix
    if (!role) toFixRole.push(u);

    // Year promotion
    if (year) {
      const next = YEAR_MAP[year];
      if (next === 'GRADUATED') {
        toGraduate.push(u);
      } else if (next) {
        toPromote.push({ ...u, newYear: next });
      } else {
        unknownYear.push(u);
      }
    }
  });

  console.log(`📋 Planned Changes:`);
  console.log(`   Role fix  (null→user)    : ${toFixRole.length} users`);
  console.log(`   Year promotion (1→2,2→3) : ${toPromote.length} users`);
  console.log(`   4th year → Graduated flag: ${toGraduate.length} users`);
  console.log(`   Unknown year (no change)  : ${unknownYear.length} users`);
  if (unknownYear.length > 0) {
    const sample = unknownYear.slice(0, 5).map(u => `"${u.year}"`).join(', ');
    console.log(`   Sample unknown values: ${sample}`);
  }
  console.log();

  if (DRY_RUN) {
    console.log('🔍 DRY RUN — no database changes made.');
    console.log('   Run without --dry-run to apply changes.\n');

    if (toPromote.length > 0) {
      console.log('Sample year promotions (first 5):');
      toPromote.slice(0, 5).forEach(u => console.log(`   ${(u.name||u.email||u.id).padEnd(30)} ${u.year} → ${u.newYear}`));
    }
    if (toGraduate.length > 0) {
      console.log(`\nSample 4th year graduates (first 5):`);
      toGraduate.slice(0, 5).forEach(u => console.log(`   ${(u.name||u.email||u.id)}`));
    }
    return;
  }

  // ── 4. Apply role fixes in batches ───────────────────────────────────
  if (toFixRole.length > 0) {
    console.log(`🔧 Fixing ${toFixRole.length} users with missing role...`);
    const ids = toFixRole.map(u => u.id);
    // Supabase in() filter for bulk update
    const { error } = await supabase
      .from('users')
      .update({ role: 'user', updatedAt: new Date().toISOString() })
      .in('id', ids);
    if (error) {
      console.error('   ❌ Role fix error:', error.message);
    } else {
      console.log(`   ✅ Fixed roles for ${toFixRole.length} users.`);
    }
  }

  // ── 5. Apply year promotions (chunked to avoid request size limits) ──
  const CHUNK = 200;
  let promoted = 0, failed = 0;

  if (toPromote.length > 0) {
    console.log(`\n🎓 Promoting years for ${toPromote.length} users...`);
    // Group by new year value (1→2, 2→3, 3→4) for bulk updates
    const byNewYear = {};
    toPromote.forEach(u => {
      byNewYear[u.newYear] = byNewYear[u.newYear] || [];
      byNewYear[u.newYear].push(u.id);
    });

    for (const [newYear, ids] of Object.entries(byNewYear)) {
      console.log(`   Setting year=${newYear} for ${ids.length} users...`);
      // Process in chunks
      for (let i = 0; i < ids.length; i += CHUNK) {
        const chunk = ids.slice(i, i + CHUNK);
        const { error } = await supabase
          .from('users')
          .update({ year: newYear, updatedAt: new Date().toISOString() })
          .in('id', chunk);
        if (error) {
          console.error(`   ❌ Chunk ${i}-${i+CHUNK} error:`, error.message);
          failed += chunk.length;
        } else {
          promoted += chunk.length;
        }
      }
    }
    console.log(`   ✅ Promoted ${promoted} users | ❌ Failed: ${failed}`);
  }

  // ── 6. Apply 4th year graduation flag ────────────────────────────────
  if (toGraduate.length > 0) {
    console.log(`\n🏆 Flagging ${toGraduate.length} graduated (4th year) users...`);
    const ids = toGraduate.map(u => u.id);
    let gradDone = 0, gradFail = 0;
    for (let i = 0; i < ids.length; i += CHUNK) {
      const chunk = ids.slice(i, i + CHUNK);
      const { error } = await supabase
        .from('users')
        .update({
          year: '4-graduated',
          updatedAt: new Date().toISOString()
        })
        .in('id', chunk);
      if (error) {
        console.error(`   ❌ Grad chunk error:`, error.message);
        gradFail += chunk.length;
      } else {
        gradDone += chunk.length;
      }
    }
    console.log(`   ✅ Graduated ${gradDone} users | ❌ Failed: ${gradFail}`);
  }

  console.log(`\n${'═'.repeat(60)}`);
  console.log('  ✅ All operations complete!');
  console.log(`${'═'.repeat(60)}\n`);

  // ── 7. Final verification ─────────────────────────────────────────────
  console.log('📊 Verifying final state...');
  const updated = await fetchAllUsers();
  const finalRoles = {}, finalYears = {};
  updated.forEach(u => {
    const r = (u.role || '').trim() || '(empty/null)';
    finalRoles[r] = (finalRoles[r] || 0) + 1;
    const y = (u.year || '').trim() || '(empty/null)';
    finalYears[y] = (finalYears[y] || 0) + 1;
  });

  console.log('\nFinal Role Breakdown:');
  Object.entries(finalRoles).sort((a,b) => b[1]-a[1]).forEach(([r,c]) => console.log(`   ${r.padEnd(20)} : ${c}`));
  console.log('\nFinal Year Breakdown:');
  Object.entries(finalYears).sort((a,b) => b[1]-a[1]).forEach(([y,c]) => console.log(`   ${String(y).padEnd(20)} : ${c}`));
}

main().catch(err => {
  console.error('💥 Fatal error:', err);
  process.exit(1);
});
