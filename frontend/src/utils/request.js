// A timeout and cancellation path that also works on older mobile browsers.
export async function requestJson(url, options = {}) {
  const { signal, timeout = 10000, ...requestOptions } = options;
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(abort, timeout);
  try {
    const response = await fetch(url, { credentials: 'include', ...requestOptions, signal: controller.signal });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw Object.assign(new Error(body.error || '서버에 연결하지 못했어요. 잠시 후 다시 시도해주세요.'), { status: response.status });
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}
