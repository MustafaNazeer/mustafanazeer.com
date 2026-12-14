/** Copied word for word from the Skills section of the resume; keep the two in sync. */
export type SkillGroup = { label: string; items: string[] };

export const skills: SkillGroup[] = [
  {
    label: 'Languages',
    items: ['Python', 'TypeScript', 'JavaScript', 'Java', 'Kotlin', 'Go', 'C++', 'C', 'SQL', 'GraphQL'],
  },
  {
    label: 'Frameworks',
    items: ['Next.js', 'React', 'Node.js', 'Fastify', 'FastAPI', 'Streamlit', 'Tailwind CSS', 'Jetpack Compose', 'Room', 'Claude API'],
  },
  {
    label: 'Machine Learning & Data',
    items: ['PyTorch', 'PyTorch Geometric', 'XGBoost', 'scikit-learn', 'ONNX', 'OpenCV', 'pandas', 'Pydantic'],
  },
  {
    label: 'Databases & Testing',
    items: ['PostgreSQL', 'MySQL', 'Supabase', 'Drizzle', 'SQLAlchemy', 'Alembic', 'pytest', 'Vitest', 'Playwright', 'fast-check'],
  },
  {
    label: 'Developer Tools',
    items: ['Git', 'GitHub', 'GitHub Actions', 'Linux', 'Docker', 'Kafka', 'CMake', 'Vercel', 'Cloudflare Pages', 'Fly.io'],
  },
];
