# Plan: API for Sending a Message to a User (by recipient user id)

## Goal

Allow the logged-in user to send a message to another user whose **user id** is given as a path variable. No need to know the conversation id in advance: the API will use or create the direct conversation between the two users.

---

## Proposed Endpoint

| Method | Path | Description |
|--------|------|-------------|
| **POST** | **/users/{user_id}/messages** | Send a message from the current user to the user with id `user_id`. Creates a direct conversation if one does not exist. |

**Path variable**

- `user_id` (int) — id of the recipient user.

**Request body**

```json
{
  "content": "Hello!"
}
```

- `content` (string, required) — message text; same rules as WebSocket (trimmed, max 4096 chars).

**Headers**

- `Authorization: Bearer <token>` — required (current user is the sender).

**Response**

- **201 Created** — message was created. Body: same `MessageResponse` shape as in `GET /conversations/{id}/messages` (id, conversation_id, sender_id, content, created_at, sender).
- Optionally include `conversation_id` in the response so the client can open that conversation or connect to its WebSocket.

**Errors**

- **400** — Cannot send message to yourself (if `user_id` equals current user’s id).
- **404** — Recipient user with that `user_id` not found.
- **401** — Not authenticated.

---

## Backend Behaviour

1. **Resolve recipient**  
   Load user by `user_id`. If not found → 404.

2. **Self-send check**  
   If `user_id == current_user.id` → 400 (optional but sensible).

3. **Conversation**  
   - Look up a conversation that has **exactly** two participants: current user and the recipient (direct chat).  
   - If none exists, create a new conversation and add both as participants.  
   - Use that conversation for the message.

4. **Create message**  
   - Insert a `Message` row: `conversation_id`, `sender_id = current_user.id`, `content` (validated/trimmed, max 4096).  
   - Return the created message in the same format as the rest of the API (e.g. `MessageResponse` with `sender` populated).

5. **Optional**  
   - If you add WebSocket broadcasting later for this flow, you could emit the new message to all connections in that conversation so other clients see it in real time.

---

## Summary

- **Route:** `POST /users/{user_id}/messages`
- **Auth:** Required (Bearer token); sender = current user, recipient = `user_id`.
- **Body:** `{ "content": "..." }`.
- **Logic:** Resolve recipient → forbid self-send → get-or-create direct conversation → create message → return 201 + message.
- **Response:** Same message schema as existing message endpoints; optionally include `conversation_id`.

If this plan matches what you want (sending to a user by id, with get-or-create conversation), the next step is to implement it in the codebase as described.
