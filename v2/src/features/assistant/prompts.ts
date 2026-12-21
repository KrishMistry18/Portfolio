export interface SuggestedPromptItem {
  id: string;
  label: string;
  query: string;
}

export const SUGGESTED_RECRUITER_PROMPTS: readonly SuggestedPromptItem[] = [
  {
    id: 'prompt-background',
    label: 'Engineering background',
    query: "Tell me about Krish's engineering background.",
  },
  {
    id: 'prompt-aiml-projects',
    label: 'Strongest AI/ML projects',
    query: 'What are his strongest AI/ML projects?',
  },
  {
    id: 'prompt-nightwatch',
    label: 'NIGHTWATCH architecture',
    query: 'How does NIGHTWATCH work?',
  },
  {
    id: 'prompt-symphonix',
    label: 'Symphonix overview',
    query: 'What is Symphonix?',
  },
  {
    id: 'prompt-internships',
    label: 'Internship outcomes',
    query: 'What did he accomplish during his internships?',
  },
  {
    id: 'prompt-skills',
    label: 'Verified technologies',
    query: 'Which technologies has he used in real projects?',
  },
  {
    id: 'prompt-leadership',
    label: 'Leadership roles',
    query: 'What leadership experience does he have?',
  },
  {
    id: 'prompt-resume',
    label: 'View résumé',
    query: 'Where can I view his résumé?',
  },
];
