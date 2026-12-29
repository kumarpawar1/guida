# Guida 4.1 system

```mermaid
flowchart TD
  R[Shared rules and lessons] --> B[Reviewed assembly]
  E[Official bank and original exercises] --> B
  P[Optional local archive] --> I[Isolated personal build]
  R --> I
  B --> C[Validate both clients]
  C --> A[Java and WebView]
  C --> W[Static PWA]
  C --> T[MCP index and diagrams]
  A --> D[Android private storage]
  W --> J[Browser storage]
  T --> S[Read-only MCP]
  C --> H[GitHub Actions]
  H --> L[Static Pages]
  H --> G[APK and AAB artifacts]
```

The native Java activity supplies local resources through an internal HTTPS origin, intercepts lesson destinations and invokes external apps. The same browser course modules run in a plain web page. The 4.1 build step composes the platform-specific views and a common course, keeping the original adaptive scheduler, video map and legal flow in one place. The generated index for the Node MCP server is a build product. Its read-only tools accept anonymous categories and practice inputs. The separate historical hosted adapter is backed up privately. No data service is required for quizzes, calculations, personalisation or document creation.

## Storage and upgrades

| Scope | Data and contract |
| --- | --- |
| Course | Static UTF-8 JSON. Question numbers are five-digit strings. Topics map in the fixed order of the review dictionary. Chapters use seconds. Money uses whole cents. See shared/schemas. |
| Learning | Device-specific scores, exam papers, language gaps, bookmarks, SRS and video selections. Community browser key guida.community.v1. The personal bank keeps guida.v1. Legacy migration paths remain in shared/static/backup.js. |
| Licence | Browser visit memory by default. Opt-in encrypted IndexedDB with an independent non-extractable key and revision checks. Android JourneyStore uses its app sandbox and Android Keystore. No production SQL database exists. |
| Updates | Service worker caches same-origin build files only and activates on a user-confirmed reload. New records can be imported locally with validation. The server cannot recover local storage. |

## Portable data

Use explicit learning export and restore between **matching editions**. Keep the latest copy from the source device and export the destination before replacing history. The journey PDF and calendar exports are readable documents. They cannot restore browser encryption keys. Reconnect checks for a newer course, not an automatic merge of personal history.

For a future user-controlled sync, use separate opt-in learning collections with immutable attempt IDs and revisioned bookmark removals. Merge only equal course IDs. Recompute spaced repetition from ordered attempts, retain deletion tombstones and resolve incompatible exam snapshots explicitly. Never synchronise identity fields, filled forms or medical material by default. A central database or auth service would add obligations without enabling any necessary 4.1 feature.

## Optional study synchronization foundation

The experimental [encrypted study relay](../sync/README.md) shares the existing backup envelope and reset/restore validation boundary. It is not deployed or connected by default. Local-only study and administrative data remain unchanged; any future client integration must use an explicit opt-in and keep administrative documents and identity information off the relay.
