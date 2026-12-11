# Keepsake API test checklist

All 13 endpoints in the README match the routes in the working tree.

| Task | Success cases | Error cases |
| --- | --- | --- |
| ☐ `GET /api/health` | `200` with `status: ok` and the current database state. Check connected and disconnected states. | Disconnected, connecting, and disconnecting each return `200` with the corresponding `db` value. |
| ☐ `GET /api/stats` | `200` with counts and daily data. Check the default of 14 days and explicit values of 1, 14, 30, and 90. | `400` for zero, values above 90, fractions, or nonnumeric `days`. |
| ☐ `POST /api/incidents/analyze` | `200` with analysis and exact, similar, or empty match results. Verify no data is saved. Groq failure or two invalid replies return `200` with fallback analysis. | `400` for invalid input, including a missing or short log or invalid environment. `413` for a log over 20,000 characters after trimming. `429` when the shared AI limit is exceeded. |
| ☐ `POST /api/incidents` | `201` for a new incident and its first occurrence. `200` for a known fingerprint, with an occurrence added to the existing incident. Concurrent identical reports should return one `201` and one `200`. | `400` for invalid report or analysis fields. `413` for an oversized log. `409` if a duplicate-key error occurs and the recovery lookup finds no incident. `404` if a known incident disappears during the update. Verify the attempted occurrence is removed. |
| ☐ `GET /api/incidents` | `200` with matching results or an empty list. Check all filters, text search, and pagination. Verify `limit` controls the page size and the response includes `total`, `page`, and `pages`. | `400` for invalid filters or pagination, such as `recurred=false`, `page=0`, or `limit=101`. |
| ☐ `GET /api/incidents/:id` | `200` with incident details and up to 20 occurrences, newest first. | `404` for a malformed ID or a well-formed unknown ID. |
| ☐ `PATCH /api/incidents/:id` | `200` when title, service, or severity is updated. Verify the changes persist and service is lowercased. | `400` for an empty patch, unsupported fields alone, or invalid values. `404` for a malformed or unknown ID. |
| ☐ `DELETE /api/incidents/:id` | `204` with an empty body. Verify the incident and its occurrences are deleted and unrelated records remain. | `404` for a malformed or unknown ID, including a repeat delete. |
| ☐ `POST /api/incidents/:id/occurrences` | `201` with the updated incident. Verify the occurrence count, fingerprint association, and linked event. | `400` for invalid report fields. `413` for an oversized log. `404` for a malformed or unknown ID. `409` if the fingerprint belongs to another incident. Verify failed links leave no stray occurrence. |
| ☐ `PATCH /api/incidents/:id/resolve` | `200` for an open incident. Verify the recorded root cause, fix steps, resolver, and resolution event. | `400` for missing or invalid resolution fields, including an empty fix-step list. `404` for a malformed or unknown ID. `409` if already resolved. |
| ☐ `PATCH /api/incidents/:id/reopen` | `200` for a resolved incident with an empty body or valid optional author and note. Verify it reopens, keeps prior fixes, and records the event. | `400` for an invalid author or note. `404` for a malformed or unknown ID. `409` if already open. |
| ☐ `POST /api/incidents/:id/postmortem` | `200` with draft Markdown and `generatedAt` for a resolved incident. Verify the draft is never saved by this request. | `404` for a malformed or unknown ID. `409` if the incident is open. `429` when the shared AI limit is exceeded. `503` if Groq fails or returns invalid output twice. |
| ☐ `PUT /api/incidents/:id/postmortem` | `200` when valid content is saved on a resolved incident. Verify stored content, timestamps, and the save event. | `400` for missing, blank, or oversized content, an invalid `generatedAt`, or an invalid author. `404` for a malformed or unknown ID. `409` if the incident is open. |

## Cross-endpoint checks

- Submit two saves of the same new log at once with `Promise.all`. Verify one incident and two occurrences are stored.
- Resolve an incident, record a new occurrence, reopen it, and resolve it again. Verify both resolutions are stored.
- After the new occurrence and before the second resolution, analyze the same log. Verify the exact match reports `recurred: true`.
