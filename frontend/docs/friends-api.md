# Friends frontend handoff

The existing study backend is built separately. These are **new proposed endpoints**, not part of the existing session API. With `VITE_API_URL` unset, friends use fictional demo profiles and account-scoped browser storage; no requests reach real users. Guest changes share one guest-demo namespace on that browser.

## GET /friends

Return the authenticated caller's `FriendsData` (types in `src/lib/api.ts`): `self_id`, public `profiles` (id, name, handle, subject, xp, streak), accepted `friend_ids`, and pending `requests` (profile_id, direction incoming/outgoing). Profile IDs must be opaque public IDs, not email addresses. Only opt-in public discovery information belongs in profiles; XP and streaks should be visible only when the profile owner permits it.

## POST /friends/actions

JSON: `{ "profile_id": "public-id", "action": "send|accept|decline|cancel|remove" }`. Return the updated `FriendsData` only after persisting the action. Reject self-requests, duplicate requests, and invalid transitions atomically. Only recipients can accept/decline incoming requests; only senders can cancel outgoing requests; only relationship members can remove it. Return JSON `{ "detail": "Readable error" }` on failures.

## Authentication and privacy

The demo auth adapter is not production authentication. Implement backend sessions and attach their credentials inside the shared `http` adapter before enabling these endpoints. Never trust frontend self_id, localStorage, or an action's claimed identity. Authenticate every request server-side and derive the caller from the session. Handle crossed requests atomically, prevent user enumeration and spam, and provide blocking/reporting before opening discovery publicly. Do not expose notes, transcripts, uploads, email addresses or whiteboards through this feature. Frontend requests are deliberately not automatically accepted.