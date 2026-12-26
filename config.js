// Where the shared list lives. This key is meant to be public: it opens nothing without one of your two sign-ins.
// Opened on a Mac for practice, the app uses the local stand-in and never touches the real list.
const practice=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
export const URL_BASE=practice?'':'https://zlxwexdvanvwtdkcdyrq.supabase.co',KEY=practice?'local':'sb_publishable_FSMcY_az5JJecl3roqMDVA_v4HGY6NE';
