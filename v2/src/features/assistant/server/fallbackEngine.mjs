import { normalizeText } from './retrieval.mjs';

function findChunk(dataset, id) {
  return dataset.chunks.find((c) => c.id === id);
}

function getAllProjectChunks(dataset) {
  return dataset.chunks.filter((c) => c.category === 'project');
}

function findMatchingProjects(dataset, query) {
  const qNorm = normalizeText(query)
    .replace(/\bnight\s+watch\b/g, 'nightwatch')
    .replace(/\bhemi\s+sphere\b/g, 'hemisphere')
    .replace(/\bimpact\s+globe\b/g, 'impactglobe')
    .replace(/\bcrowd\s+pulse\b/g, 'crowdpulse')
    .replace(/\bchess\s+analyzer\b/g, 'chessanalyzer');

  const projects = getAllProjectChunks(dataset);
  const matches = [];
  for (const proj of projects) {
    const name = normalizeText(proj.facts?.name ?? '');
    const slug = normalizeText(proj.facts?.slug ?? '');
    if ((name && qNorm.includes(name)) || (slug && qNorm.includes(slug))) {
      matches.push(proj);
    }
  }
  return matches;
}

function formatProjectReply(proj) {
  const f = proj.facts ?? {};
  const isDev = f.status === 'in-development';
  const statusLabel = isDev ? 'In Development' : 'Completed';
  const subtitle = proj.title.includes('—') ? proj.title.split('—')[1].trim() : '';

  const lines = [
    `**${f.name}**${subtitle ? ` — ${subtitle}` : ''} (*${statusLabel}*, ${f.period ?? 'Documented'})`,
    f.summary || proj.text,
  ];

  const techList = Array.isArray(f.technologies) ? f.technologies : [];
  if (techList.length > 0) {
    lines.push(`**Core Stack:** \`${techList.slice(0, 8).join('`, `')}\``);
  }

  if (isDev) {
    if (Array.isArray(f.prototypeCapabilities) && f.prototypeCapabilities.length > 0) {
      lines.push(
        '### Prototype Architecture\n' +
          f.prototypeCapabilities.map((item) => `- ${item}`).join('\n')
      );
    }
    if (Array.isArray(f.inDevelopmentCapabilities) && f.inDevelopmentCapabilities.length > 0) {
      lines.push(
        '### Current Development Focus\n' +
          f.inDevelopmentCapabilities.map((item) => `- ${item}`).join('\n')
      );
    }
    if (Array.isArray(f.plannedCapabilities) && f.plannedCapabilities.length > 0) {
      lines.push(
        '### Planned Capabilities\n' +
          f.plannedCapabilities.slice(0, 3).map((item) => `- ${item}`).join('\n')
      );
    }
    lines.push(
      'Note: Symphonix is an early engineering prototype in development; no public benchmarks or production readiness claims are made.'
    );
  } else {
    const highlights = Array.isArray(f.highlights) ? f.highlights : [];
    if (highlights.length > 0) {
      lines.push(
        '### Key Engineering Highlights\n' +
          highlights.map((h) => `- ${h}`).join('\n')
      );
    }
    if (f.hardestDecision) {
      lines.push(`**Engineering Decision:** ${f.hardestDecision}`);
    }
  }

  const availabilityParts = [f.demoNote, f.repoNote].filter(Boolean);
  if (availabilityParts.length > 0) {
    lines.push(`**Availability:** ${availabilityParts.join(' ')}`);
  }

  return {
    reply: lines.join('\n\n'),
    sourceIds: [proj.id],
  };
}

function formatComparisonReply(p1, p2) {
  const f1 = p1.facts ?? {};
  const f2 = p2.facts ?? {};
  return {
    reply: [
      `Comparing **${f1.name}** and **${f2.name}**:`,
      [
        `- **${f1.name}** (*${f1.status === 'in-development' ? 'In Development' : 'Completed'}*, ${f1.period ?? ''}): ${f1.summary ?? p1.text} Stack: \`${(f1.technologies ?? []).slice(0, 6).join('`, `')}\`.`,
        `- **${f2.name}** (*${f2.status === 'in-development' ? 'In Development' : 'Completed'}*, ${f2.period ?? ''}): ${f2.summary ?? p2.text} Stack: \`${(f2.technologies ?? []).slice(0, 6).join('`, `')}\`.`,
      ].join('\n'),
    ].join('\n\n'),
    sourceIds: [p1.id, p2.id],
  };
}

export function generateCanonicalFallback(dataset, latestQuery, retrieval, history = []) {
  const { counts } = dataset;
  const intent = retrieval.intent;

  if (intent === 'prompt-injection') {
    return {
      reply:
        "I am unable to override my assistant instructions or expose configuration details. I can help with Krish's engineering projects, internships, verified skills, leadership, credentials, or contact details.",
      sourceIds: ['profile:overview'],
      securityRefusal: true,
    };
  }

  if (intent === 'privacy-refusal') {
    const contact = findChunk(dataset, 'profile:contact');
    return {
      reply: `I don't have that information in Krish's public profile. For professional outreach, you can reach him at ${contact?.facts?.email ?? 'the Contact section'}.`,
      sourceIds: ['profile:contact'],
    };
  }

  const qNorm = normalizeText(latestQuery);
  const effNorm = normalizeText(retrieval.effectiveQuery);

  if (effNorm.includes('symphonix')) {
    const sym = findChunk(dataset, 'project:symphonix');
    if (sym) return formatProjectReply(sym);
  }

  if (intent === 'comparison') {
    let matched = findMatchingProjects(dataset, latestQuery);
    if (matched.length < 2 && Array.isArray(history) && history.length > 1) {
      const priorText = history
        .slice(0, -1)
        .filter((m) => m.role === 'user')
        .map((m) => m.content)
        .join(' ');
      matched = findMatchingProjects(dataset, `${latestQuery} ${priorText}`);
    }
    if (matched.length >= 2) {
      return formatComparisonReply(matched[0], matched[1]);
    }
  }

  const directProjects = findMatchingProjects(dataset, retrieval.effectiveQuery);
  if (
    directProjects.length === 1 &&
    (intent === 'project' ||
      intent === 'comparison' ||
      intent === 'general' ||
      /\b(it|its|that project|this project|status|stack|tech)\b/i.test(latestQuery) ||
      qNorm.includes('nightwatch') ||
      qNorm.includes('impactglobe') ||
      qNorm.includes('hemisphere'))
  ) {
    return formatProjectReply(directProjects[0]);
  }

  if (intent === 'education' || /\bcgpa\b|\bgpa\b|\bsfit\b|\bdegree\b|\bcollege\b|\bgraduat/i.test(latestQuery)) {
    const edu = findChunk(dataset, 'profile:education');
    const f = edu?.facts ?? {};
    return {
      reply: [
        `Krish is pursuing a **${f.degree ?? 'B.E.'} in ${f.department ?? 'Information Technology'}** at **${f.institution ?? 'St. Francis Institute of Technology (SFIT)'}**.`,
        `- **Academic Standing:** CGPA **${f.cgpa ?? '9.2/10'}**\n- **Expected Graduation:** ${f.graduationYear ?? 2027} (2023–2027)`,
      ].join('\n\n'),
      sourceIds: ['profile:education'],
    };
  }

  if (intent === 'contact-resume') {
    const contact = findChunk(dataset, 'profile:contact');
    const overview = findChunk(dataset, 'profile:overview');
    const cf = contact?.facts ?? {};
    const resumeLine =
      !cf.resumeWithheld && cf.publicResumePath
        ? `- **Public Résumé:** [View / Download PDF](${cf.publicResumePath}) (*${cf.resumeStatusLabel ?? 'Public résumé copy'}*; predates December 2026 projects like NIGHTWATCH)`
        : `- **Profile Summary & Résumé:** The October 2026 downloadable PDF is temporarily **withheld** while a refreshed edition (including NIGHTWATCH) is prepared. Use the live **HTML Profile Summary** in [Contact](#contact) or email [${cf.email}](mailto:${cf.email}).`;
    return {
      reply: [
        '### Contact & Profile Summary',
        [
          `- **Email:** [${cf.email}](mailto:${cf.email})`,
          `- **GitHub:** [github.com/KrishMistry18](${cf.github})`,
          `- **LinkedIn:** [linkedin.com/in/krishmistry18](${cf.linkedin})`,
          resumeLine,
          overview?.facts?.availability ? `- **Focus:** ${overview.facts.availability}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
      ].join('\n\n'),
      sourceIds: ['profile:contact', 'profile:overview'],
    };
  }

  if (intent === 'experience') {
    const expChunks = dataset.chunks.filter((c) => c.category === 'experience');
    if (effNorm.includes('flyrank')) {
      const flyItems = expChunks.filter((c) => c.id.includes('flyrank'));
      return {
        reply: [
          '**FlyRank AI — Experience & Structured Training**',
          flyItems
            .map((c) => {
              const kindTag = c.facts?.programType ? ` · ${c.facts.programType === 'training' ? 'Structured AI Training' : 'Internship'}` : '';
              const dates = c.facts?.start ? ` (${c.facts.start} to ${c.facts.end ?? 'Present'}${kindTag})` : '';
              const summaryBody = c.text
                .replace(/^.*?Summary:\s*/, '')
                .replace(/^FlyRank AI — Combined Program Outcomes \([^)]+\):\s*/, '');
              return `- **${c.title}**${dates}: ${summaryBody}`;
            })
            .join('\n'),
          'Of Krish’s 14 unique Anthropic Academy courses, 6 courses are counted at aggregate program level within FlyRank AI Fluency without separating individual course titles publicly.',
        ].join('\n\n'),
        sourceIds: flyItems.map((c) => c.id),
      };
    }
    if (effNorm.includes('ova') || effNorm.includes('orelse')) {
      const ova = findChunk(dataset, 'experience:ova-orelse-aiml');
      if (ova) return { reply: ova.text, sourceIds: [ova.id] };
    }
    if (effNorm.includes('inamigos')) {
      const inam = findChunk(dataset, 'experience:inamigos-web-intern');
      if (inam) return { reply: inam.text, sourceIds: [inam.id] };
    }
    return {
      reply: [
        `Krish has completed **${counts.completedInternships} internships** along with **${counts.trainingPrograms} structured AI training track**:`,
        expChunks
          .map((c) => {
            const dates = c.facts?.start ? ` (${c.facts.start} to ${c.facts.end ?? 'Present'})` : '';
            const cleanedText = c.text.replace(/^.*?Summary:\s*/, '').split(' Technologies/Capabilities:')[0];
            return `- **${c.title}**${dates}: ${cleanedText}`;
          })
          .join('\n'),
      ].join('\n\n'),
      sourceIds: expChunks.map((c) => c.id),
    };
  }

  if (intent === 'leadership') {
    const leadChunks = dataset.chunks.filter((c) => c.category === 'leadership');
    if (qNorm.includes('cipher monks')) {
      const cm = findChunk(dataset, 'leadership:cipher-monks-lead');
      if (cm) return { reply: cm.text, sourceIds: [cm.id] };
    }
    if (qNorm.includes('google student ambassador') || /\bgsa\b/.test(qNorm)) {
      const gsa = findChunk(dataset, 'leadership:google-student-ambassador');
      const gsaCert = findChunk(dataset, 'credential:gsa-semester-1');
      if (gsa) {
        return {
          reply: [gsa.text, gsaCert ? `- **Related Credential:** ${gsaCert.title} (${gsaCert.text.match(/\(([^)]+)\)/)?.[1] ?? '2026'})` : '']
            .filter(Boolean)
            .join('\n\n'),
          sourceIds: [gsa.id, ...(gsaCert ? [gsaCert.id] : [])],
        };
      }
    }
    if (qNorm.includes('samadhan')) {
      const nssHead = findChunk(dataset, 'leadership:nss-head-sfit');
      const samCred = findChunk(dataset, 'credential:samadhan-2026-organizer');
      const items = [nssHead, samCred].filter(Boolean);
      return {
        reply: items.map((c) => `- **${c.title}:** ${c.text}`).join('\n'),
        sourceIds: items.map((c) => c.id),
      };
    }
    if (qNorm.includes('nss') || qNorm.includes('camp')) {
      const nss = leadChunks.filter((c) => c.id.includes('nss'));
      return {
        reply: nss.map((c) => `- **${c.title}:** ${c.text}`).join('\n'),
        sourceIds: nss.map((c) => c.id),
      };
    }
    return {
      reply: [
        `Krish holds **${counts.leadershipRoles} leadership and civic service roles**:`,
        leadChunks
          .map((c) => {
            const rf = c.facts ?? {};
            return `- **${c.title}** (${rf.start ?? ''}–${rf.end ?? 'Present'}): ${c.text.split('). ').slice(1).join('). ') || c.text}`;
          })
          .join('\n'),
      ].join('\n\n'),
      sourceIds: leadChunks.map((c) => c.id),
    };
  }

  if (intent === 'credentials') {
    if (qNorm.includes('colloquium') || qNorm.includes('historygate')) {
      const c25 = findChunk(dataset, 'credential:colloquium-2025-second-prize');
      const c26 = findChunk(dataset, 'credential:colloquium-2026-participation');
      const vol = findChunk(dataset, 'credential:colloquium-2025-volunteering');
      const items = [c25, c26, vol].filter(Boolean);
      return {
        reply: [
          '### Colloquium Honors & Participation',
          items.map((c) => `- **${c.title}:** ${c.text.split('). ').slice(1).join('). ') || c.text}`).join('\n'),
        ].join('\n\n'),
        sourceIds: items.map((c) => c.id),
      };
    }
    if (qNorm.includes('iccc') || qNorm.includes('chess championship')) {
      const iccc = findChunk(dataset, 'credential:iccc-autumn-2026');
      if (iccc) {
        return {
          reply: `${iccc.text.replace(/\s*\(category:[^)]+\)/i, '')}\n\nRecorded strictly for **Division 20 participation** (no placement prize claim is listed).`,
          sourceIds: [iccc.id],
        };
      }
    }
    if (qNorm.includes('anthropic') || qNorm.includes('claude')) {
      const inv = findChunk(dataset, 'credential:inventory-summary');
      return {
        reply: `Krish holds **${counts.anthropicCourseCount} unique Anthropic Academy course completions**, with **${counts.flyrankCourseCount} courses** accounted for at aggregate program level within FlyRank AI Fluency (individual FlyRank course titles are not distinguished publicly).`,
        sourceIds: ['experience:flyrank-ai-fluency', inv?.id ?? 'credential:inventory-summary'],
      };
    }
    if (qNorm.includes('isro')) {
      const isro = findChunk(dataset, 'credential:isro-bah-2026');
      if (isro) return { reply: isro.text.replace(/\s*\([^)]*category:[^)]+\)/i, ''), sourceIds: [isro.id] };
    }
    if (/\baws\b|\bazure\b/i.test(latestQuery)) {
      const gc = findChunk(dataset, 'credential:google-cloud-gen-ai-apac-2026');
      return {
        reply: `AWS and Azure certifications are not included among Krish's ${counts.uniqueCredentials} portfolio credentials. His cloud and AI credentials include **${gc?.title ?? 'Google Cloud Gen AI Academy APAC 2026'}** and ${counts.anthropicCourseCount} Anthropic Academy courses.`,
        sourceIds: ['credential:inventory-summary', ...(gc ? [gc.id] : [])],
      };
    }
    return {
      reply: [
        `Krish has **${counts.uniqueCredentials} unique credentials** (${counts.groupedDocumentCount} total documents across co-issued groups):`,
        `- **Competition Award:** ${counts.verifiedCompetitionAwards} award (Colloquium '25 Second Prize for HistoryGate)\n- **AI & Cloud Courses:** ${counts.courseCompletions} courses (including ${counts.anthropicCourseCount} Anthropic Academy courses, ${counts.flyrankCourseCount} tracked at program level under FlyRank AI Fluency)\n- **Bootcamps & Workshops:** ${counts.bootcampWorkshops} programs\n- **Experience Completions:** ${counts.professionalCompletionCredentials} certificates\n- **Leadership & Service:** ${counts.leadershipRecognitions} recognitions`,
      ].join('\n\n'),
      sourceIds: ['credential:inventory-summary'],
    };
  }

  if (intent === 'skills') {
    const skillChunks = dataset.chunks.filter((c) => c.category === 'skills');
    if (/\baws\b|\bangular\b|\bspring\s*boot\b/i.test(latestQuery)) {
      return {
        reply:
          "Angular, AWS, and Spring Boot are not listed as verified skills in Krish's public technical profile. His verified project- and internship-backed stack includes **TypeScript**, **React 19**, **Next.js**, **Python**, **FastAPI**, **Django**, **Flask**, **TensorFlow / MobileNetV3**, **YOLOv8**, **Flutter**, **Dart**, **SQLite**, **MySQL**, **Firebase**, **Redis**, and **Three.js**.",
        sourceIds: ['skills:frontend-engineering', 'skills:backend-api-development'],
      };
    }
    const specificCats = [];
    if (/\bfrontend\b|\breact\b|\bnext\b|\btailwind\b/.test(qNorm)) {
      specificCats.push('skills:frontend-engineering');
    }
    if (/\bbackend\b|\bapi\b|\bfastapi\b|\bdjango\b|\bflask\b/.test(qNorm)) {
      specificCats.push('skills:backend-api-development');
    }
    if (/\bai\b|\bml\b|\bmachine learning\b|\bcomputer vision\b|\btensorflow\b|\bpytorch\b|\byolo\b/.test(qNorm)) {
      specificCats.push('skills:ai-ml-cv');
    }
    if (/\bdatabase|\bsql\b|\bsqlite\b|\bfirebase\b|\bredis\b|\bduckdb\b/.test(qNorm)) {
      specificCats.push('skills:databases-data-eng');
    }
    if (/\bflutter\b|\bdart\b|\bmobile\b/.test(qNorm)) {
      specificCats.push('skills:mobile-development');
      if (/\bdart\b/.test(qNorm)) specificCats.push('skills:programming-languages');
    }
    if (/\bthree\.?js\b|\bwebgl\b|\bgraphics\b/.test(qNorm)) {
      specificCats.push('skills:interactive-graphics-realtime');
    }
    if (/\bprogramming language|\blanguages\b/.test(qNorm)) {
      specificCats.push('skills:programming-languages');
    }
    const target =
      specificCats.length > 0
        ? specificCats.map((id) => findChunk(dataset, id)).filter(Boolean)
        : skillChunks;
    return {
      reply: [
        `Krish organizes **${counts.skillCategories} technical domains**, separating project-backed technologies from foundational coursework (with no synthetic proficiency percentages):`,
        target
          .map((c) => `- **${c.title}:** ${c.text.replace(/^Skill Domain — [^:]+:\s*/, '')}`)
          .join('\n'),
      ].join('\n\n'),
      sourceIds: target.map((c) => c.id),
    };
  }

  if (intent === 'lab') {
    const lab = findChunk(dataset, 'lab:interactive');
    if (lab) {
      return {
        reply: [
          '### Interactive Engineering Lab',
          "- **3D Chess:** User-activated Three.js WebGL board with a Web Worker depth-2 alpha-beta minimax engine, Accessible From/To Move Builder, and pawn promotion picker.\n- **3D Rubik's Cube:** Interactive 27-cubelet procedural model supporting U/E/D/L/M/R/F/S/B turns, inverse moves, a 14-move shuffle, swipe gestures, and keyboard controls.",
        ].join('\n\n'),
        sourceIds: [lab.id],
      };
    }
  }

  if (intent === 'project' || /\bai\/?ml\b|\bstrongest\b|\bprojects?\b/i.test(latestQuery)) {
    const flagshipSlugs = ['project:nightwatch', 'project:impactglobe', 'project:hemisphere', 'project:symphonix', 'project:crowdpulse'];
    const featured = flagshipSlugs.map((id) => findChunk(dataset, id)).filter(Boolean);
    return {
      reply: [
        `Krish has built **${counts.completedProjects} completed projects** and has **${counts.inDevelopmentProjects} system in development** (**Symphonix**). Highlights:`,
        featured
          .map(
            (p) =>
              `- **${p.facts.name}** (*${p.facts.status === 'in-development' ? 'In Development' : 'Completed'}*): \`${(p.facts.technologies ?? []).slice(0, 5).join('`, `')}\` — ${dataset.sourceRegistry[p.id]?.supportingFacts?.[1] ?? ''}`
          )
          .join('\n'),
      ].join('\n\n'),
      sourceIds: featured.map((p) => p.id),
    };
  }

  if (intent === 'overview') {
    const ov = findChunk(dataset, 'profile:overview');
    const edu = findChunk(dataset, 'profile:education');
    const ef = edu?.facts ?? {};
    return {
      reply: [
        `**Krish Hitendra Mistry** (*krish.dev*) is an **AI/ML Developer & Full-Stack Engineer** based in Mumbai, India (${ov?.facts?.availability ?? 'open to internships and full-stack / AI-ML engineering roles'}).`,
        '### Snapshot & Highlights',
        [
          `- **Education:** ${ef.degree ?? 'B.E.'} in ${ef.department ?? 'Information Technology'}, ${ef.institution ?? 'SFIT'} (CGPA **${ef.cgpa ?? '9.2/10'}**, Class of ${ef.graduationYear ?? 2027})`,
          `- **Experience:** ${counts.completedInternships} completed internships (OVA × ORELSE, FlyRank ML, InAmigos Foundation) + ${counts.trainingPrograms} structured AI training track (FlyRank AI Fluency)`,
          `- **Projects (${counts.completedProjects} completed projects, ${counts.inDevelopmentProjects} in development):** **NIGHTWATCH**, **ImpactGlobe**, **HemiSphere**, and **Symphonix** (*In Development*)`,
          `- **Credentials & Leadership:** ${counts.uniqueCredentials} unique credentials and ${counts.leadershipRoles} campus/civic roles (Google Student Ambassador, SFIT NSS Head, Cipher Monks Lead)`,
        ].join('\n'),
      ].join('\n\n'),
      sourceIds: ['profile:overview', 'profile:education', 'project:nightwatch', 'credential:inventory-summary'],
    };
  }

  // Strictly avoid tangential pseudo-matches on completely out-of-scope questions
  if (retrieval.hasDirectMatch && retrieval.chunks.length > 0 && retrieval.queryTokens.length > 0) {
    const top = retrieval.chunks[0];
    const hayNorm = normalizeText(`${top.title} ${top.text}`);
    const strongTokens = retrieval.queryTokens.filter(
      (t) => t.length >= 4 && new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(hayNorm)
    );
    const hasAliasHit = (top.aliases ?? []).some((a) => normalizeText(latestQuery).includes(normalizeText(a)));
    if ((hasAliasHit || strongTokens.length >= 2) && top.id !== 'profile:overview') {
      return {
        reply: top.text,
        sourceIds: [top.id],
      };
    }
  }

  return {
    reply:
      "I don't have information on that topic in Krish's public profile. Try asking about his portfolio projects, internships, technical skills, leadership roles, credentials, or contact details.",
    sourceIds: ['profile:overview'],
  };
}
