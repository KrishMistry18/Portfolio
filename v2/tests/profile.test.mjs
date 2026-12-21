import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';

const profileUrl = new URL('../../data/profile.json', import.meta.url);
const rawText = readFileSync(profileUrl, 'utf8');
const p = JSON.parse(rawText);
const publicDir = new URL('../public/', import.meta.url);

function walkFiles(dirUrl) {
  const out = [];
  const entries = readdirSync(dirUrl, { withFileTypes: true });
  for (const entry of entries) {
    const childUrl = new URL(entry.name + (entry.isDirectory() ? '/' : ''), dirUrl);
    if (entry.isDirectory()) {
      out.push(...walkFiles(childUrl));
    } else {
      out.push(childUrl.pathname);
    }
  }
  return out;
}

test('profile structure, reconciled dates, LinkedIn, and NIGHTWATCH sanitation', () => {
  assert.equal(p.profile.name, 'Krish Hitendra Mistry');
  assert.equal(p.profile.title, 'AI/ML Developer & Full-Stack Engineer');
  assert.equal(p.profile.avatarPath, 'assets/profile/My_profile_picture.jpeg');
  assert.equal(p.profile.publicResumePath, 'assets/docs/Krish_Mistry_Resume_Public.pdf');
  assert.equal(p.contact.linkedin, 'https://linkedin.com/in/krishmistry18');
  assert.equal(p.education.cgpa, 9.2);
  assert.equal(p.education.cgpaScale, 10);
  assert.equal(p.education.graduationYear, 2027);

  // Reconciled experience & leadership dates
  const ova = p.experience.find((e) => e.company.includes('OVA'));
  assert.ok(ova);
  assert.equal(ova.programType, 'internship');
  assert.equal(ova.start, '2026-07-20');
  assert.equal(ova.end, '2026-10-19');

  const flyMl = p.experience.find((e) => e.role === 'Machine Learning Intern');
  assert.ok(flyMl);
  assert.equal(flyMl.programType, 'internship');
  assert.equal(flyMl.start, '2026-07-01');
  assert.equal(flyMl.end, '2026-09-03');

  const flyFluency = p.experience.find((e) => e.role === 'AI Fluency');
  assert.ok(flyFluency);
  assert.equal(flyFluency.programType, 'training');
  assert.equal(flyFluency.start, '2026-07-01');
  assert.equal(flyFluency.end, '2026-09-13');

  const inamigos = p.experience.find((e) => e.company === 'InAmigos Foundation');
  assert.ok(inamigos);
  assert.equal(inamigos.start, '2026-06-03');
  assert.equal(inamigos.end, '2026-06-18');

  const gsa = p.leadership.find((l) => l.role === 'Google Student Ambassador');
  assert.ok(gsa);
  assert.equal(gsa.start, '2026-05');
  assert.equal(gsa.end, '2026-12');

  const cipherMonks = p.leadership.find((l) => l.organization === 'Cipher Monks');
  assert.ok(cipherMonks);
  assert.equal(cipherMonks.start, '2025-06');
  assert.equal(cipherMonks.status, 'active');

  // Reconciled project identities including NIGHTWATCH & Symphonix
  assert.equal(new Set(p.projects.map((x) => x.name)).size, p.projects.length);
  assert.equal(p.projects.length, 12);

  const nw = p.projects.find((x) => x.name === 'NIGHTWATCH');
  assert.ok(nw);
  assert.equal(nw.status, 'completed');
  assert.equal(nw.period, '2026-12');
  assert.equal(nw.repoUrl, 'https://github.com/KrishMistry18/DigiPlus');
  assert.equal(nw.liveUrl, 'https://nightwatch-5cpu.onrender.com/');

  assert.match(p.projects.find((x) => x.name === 'ImpactGlobe').description, /geopolitical/i);
  assert.match(p.projects.find((x) => x.name === 'HemiSphere').description, /community safety/i);
  const symphonix = p.projects.find((x) => x.name === 'Symphonix');
  assert.equal(symphonix.status, 'in-development');
  assert.ok(Array.isArray(symphonix.ownerReportedCapabilities) && symphonix.ownerReportedCapabilities.length > 0);
  assert.ok(Array.isArray(symphonix.inDevelopmentCapabilities) && symphonix.inDevelopmentCapabilities.length > 0);
  assert.ok(Array.isArray(symphonix.plannedCapabilities) && symphonix.plannedCapabilities.length > 0);

  // P2 About & Journey canonical sections
  assert.ok(p.profile.supportingStatement.length > 10);
  assert.ok(p.about && p.about.pillars.length === 4);
  assert.ok(Array.isArray(p.journey) && p.journey.length >= 7);
  assert.equal(new Set(p.journey.map((j) => j.id)).size, p.journey.length);
  const milestoneCategories = new Set(p.journey.map((j) => j.category));
  assert.ok(milestoneCategories.has('education'));
  assert.ok(milestoneCategories.has('internship'));
  assert.ok(milestoneCategories.has('training'));
  assert.ok(milestoneCategories.has('leadership'));

  // Ensure unsupported/confidential metrics & receipts are absent
  assert.equal(rawText.includes('74.6%'), false);
  assert.equal(rawText.includes('DGP1.'), false);
  assert.equal(rawText.includes('66,900.80'), false);
  assert.equal(rawText.includes('42.06'), false);
  assert.equal(rawText.includes('96194'), false);

  for (const x of p.experience) {
    assert.ok(x.start <= x.end);
  }
});

test('all referenced v2 public assets exist and sensitive documents/PII are excluded', () => {
  const referenced = [
    p.profile.avatarPath,
    p.profile.avatarOptimizedPath,
    p.profile.publicResumePath,
    ...p.experience.map((e) => e.logoPath),
    ...p.leadership.map((l) => l.logoPath),
    ...p.projects.map((pr) => pr.imagePath),
    ...p.projects.map((pr) => pr.optimizedImagePath),
  ].filter(Boolean);

  for (const rel of referenced) {
    const fileUrl = new URL(rel, publicDir);
    assert.ok(existsSync(fileUrl), `Expected v2/public/${rel} to exist`);
    assert.ok(statSync(fileUrl).size > 0, `Expected v2/public/${rel} to be non-empty`);
  }

  const allPublicFiles = walkFiles(publicDir);
  for (const filePath of allPublicFiles) {
    const lower = filePath.toLowerCase();
    if (lower.endsWith('.pdf')) {
      assert.ok(
        lower.endsWith('krish_mistry_resume_public.pdf'),
        `Unexpected unredacted PDF in v2/public: ${filePath}`
      );
    }
    assert.equal(lower.endsWith('.docx'), false, `Editable DOCX leaked into v2/public: ${filePath}`);
    assert.equal(lower.includes('signature'), false, `Signature image leaked into v2/public: ${filePath}`);
    assert.equal(lower.includes('offer-letter'), false, `Offer letter leaked into v2/public: ${filePath}`);
    assert.equal(lower.includes('contract'), false, `Contract leaked into v2/public: ${filePath}`);
    assert.equal(lower.includes('recommendation'), false, `Recommendation leaked into v2/public: ${filePath}`);
    assert.equal(lower.includes('nss_head_certificate'), false, `Unredacted NSS JPG leaked into v2/public: ${filePath}`);
    assert.equal(lower.includes('nss_volunteer.jpg'), false, `Unredacted NSS JPG leaked into v2/public: ${filePath}`);
  }
});
