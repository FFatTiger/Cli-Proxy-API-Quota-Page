export const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
  const res = await fetch(`/api${endpoint}`, options);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API Error ${res.status}: ${text}`);
  }
  return res;
};
