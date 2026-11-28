import { Link } from 'react-router-dom';
import { PostFeedList } from './components/PostFeedList';
import { useBookmarks } from './hooks';

export default function BookmarksPage() {
  const query = useBookmarks();
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-xl font-semibold tracking-tight">Saved posts</h1>
      <PostFeedList
        query={query}
        empty={
          <div className="rounded-lg border border-line bg-surface p-10 text-center">
            <p className="text-sm font-medium">Nothing saved yet</p>
            <p className="mt-1 text-sm text-muted">Use “Save” on a post to keep it here.</p>
            <Link to="/app" className="mt-4 inline-block text-sm text-primary hover:underline">
              Back to feed
            </Link>
          </div>
        }
      />
    </div>
  );
}