# Swift Reports — Design System v2.0 adoption

Scope: existing Reports v3 interface only. Reference: Swift Staff Portal DESIGN-SYSTEM.md v2.0 and MOTION.md v1.1. Preserve existing system typography, approved navy palette, native report fields, teacher identity, default report date, report schema, bilingual descriptors, PDF format, file naming, server endpoints, access controls and Drive destination.

## Form and assessment
- Use local 4–24px spacing primitives and consistent 8px control radius.
- Report fields and actions have at least 44px minimum height; retain 48px phone inputs, assessment-map targets, native form navigation and narrow-screen layout.
- Preserve the existing required details, ten assessments, quick-fill semantics and assessment guidance. Progress measures selected assessments only, not PDF generation.
- Keep visible keyboard focus during activation and retain forced-colour cues.

## Saving and recovery
- Both primary save controls expose aria-busy from the actual pending operation. Existing request guards and disabling remain unchanged.
- Mobile action names reflect review, save, pending, existing/saved PDF and retry. Desktop retry label reflects an unconfirmed save.
- No percentage or fake progress for PDF creation. Existing truthful save status remains available without motion. The existing submission ID and revision logic are untouched. For an unconfirmed response, advise checking the register before retrying the unchanged report.
- Completion bars use the existing 160ms Swift Motion v1.1 state token, with movement disabled under reduced-motion preference. The status dot stays static. The existing request-bound spinner remains, with reduced-motion fallback.

## Verification and release
- Test with fictitious students in the authorised test environment only. The existing README explicitly identifies a separate test backend; do not change the endpoint, use live student data, or infer production backend approval from the public launcher.
- Confirm successful, existing, warning, failed/uncertain and expired-session saves; same-submission retry; no duplicate save; mobile and desktop action labels; keyboard navigation; reduced motion; report download and preview. Verify actual Google Drive PDF generation and naming only in an authorised test session.
- No new dependencies, storage, network requests or backend changes. No change to public report-date source. Runtime QA and deployment require separate evidence and authorisation.
