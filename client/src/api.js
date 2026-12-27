export async function api(url, method = 'GET', body) {
  const isForm = body instanceof FormData;
  const token = localStorage.getItem('token');
  const res = await fetch('/api' + url, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body && !isForm && { 'Content-Type': 'application/json' }),
    },
    body: isForm ? body : body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}

export const date = (d) => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
export const imageUrl = (image) => typeof image === 'string' ? `/uploads/${image}` : image?.secure_url || '';

export const languages = ['English', 'Arabic', 'Hindi', 'Urdu', 'Bengali', 'Spanish', 'French', 'Chinese', 'Portuguese', 'Russian', 'Indonesian', 'German', 'Japanese', 'Turkish', 'Persian'];

export async function share(post, { toast, dialog }) {
  const url = `${location.origin}/post/${post._id}`;
  if (navigator.share) {
    try { await navigator.share({ title: post.title, url }); }
    catch (error) {
      if (error.name !== 'AbortError') toast('Unable to share this article.');
    }
    return;
  }
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(url);
      toast('Link copied');
      return;
    } catch {
      toast('Automatic copy is unavailable. Copy the link below.');
    }
  }
  await dialog({ type: 'prompt', title: 'Copy article link', message: 'Copy this link to share the article.', value: url, inputLabel: 'Article link', confirmLabel: 'Done' });
}
