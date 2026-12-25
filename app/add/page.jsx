import AddProjects from '../../components/AddProjects';

export const metadata = { title: 'Projects | Amyaaz Aumeer', robots: { index: false, follow: false } };

export default function Add() {
  return <AddProjects branch={process.env.VERCEL_GIT_COMMIT_REF || 'nextjs-push2'} />;
}
