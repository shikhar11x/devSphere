import { ArrowLeft, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { ApiError } from '@/lib/apiClient';
import { errMsg } from '@/lib/utils';
import { CommentSection } from './components/CommentSection';
import { PostCard } from './components/PostCard';
import { ReportButton } from './components/ReportButton';
import { useDeletePost, usePost } from './hooks';

export default function PostDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const q = usePost(id);
  const del = useDeletePost();

  if (q.isLoading) return <div className="mx-auto h-64 max-w-2xl animate-pulse rounded-lg bg-surface" role="status" aria-label="Loading post" />;

  if (q.isError || !q.data) {
    const missing = q.error instanceof ApiError && (q.error.status === 404 || q.error.status === 400);
    return (
      <div className="mx-auto max-w-2xl rounded-lg border border-line bg-surface p-10 text-center">
        <h1 className="text-lg font-semibold">{missing ? 'Post not found' : "Couldn't load this post"}</h1>
        <p className="mt-1 text-sm text-muted">{missing ? 'It may have been deleted.' : 'Check your connection and try again.'}</p>
        {missing ? (
          <Link to="/app" className="mt-4 inline-block text-sm text-primary hover:underline">
            Back to feed
          </Link>
        ) : (
          <Button variant="secondary" className="mt-4" onClick={() => q.refetch()}>
            Try again
          </Button>
        )}
      </div>
    );
  }

  const post = q.data;
  const onDelete = () => {
    if (!window.confirm('Delete this post? This cannot be undone.')) return;
    del.mutate(post.id, {
      onSuccess: () => {
        toast.success('Post deleted');
        navigate('/app', { replace: true });
      },
      onError: (e) => toast.error(errMsg(e)),
    });
  };

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/app" className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft className="size-4" aria-hidden /> Back to feed
      </Link>
      <PostCard post={post} detail />
      <div className="mt-2 flex justify-end">
        {post.viewer.isAuthor ? (
          <Button variant="ghost" size="sm" loading={del.isPending} onClick={onDelete} className="text-danger hover:text-danger">
            <Trash2 className="size-4" aria-hidden /> Delete post
          </Button>
        ) : (
          <ReportButton kind="posts" id={post.id} />
        )}
      </div>
      <CommentSection postId={post.id} count={post.commentCount} />
    </div>
  );
}