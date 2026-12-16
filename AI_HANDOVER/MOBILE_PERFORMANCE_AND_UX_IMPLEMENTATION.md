# Prime Auto Care — Mobile Performance & UX Implementation Notes

Branch: feature/prime-auto-care-luxury-3d-experience
Updated: 2026-12-16

## Implemented in source

### Public showroom website
- The Model Viewer library is no longer loaded eagerly at page parse.
- The WebGL viewer library is dynamically imported only when the showroom approaches the viewport.
- The GLB model uses lazy loading and interaction-based reveal.
- 360-degree auto-rotation is off by default; the customer explicitly starts it.
- Reduced-motion preference is respected.
- Devices reporting Save-Data or <=2 GB device memory do not auto-rotate.
- Existing static Prime Auto Care photo fallback remains available when WebGL/model loading fails.
- Booking links and non-3D content remain independent of the 3D viewer.

### Booking portal
- Mobile form controls have a 48px minimum target height and 16px input text to avoid accidental taps and iOS zoom.
- Time slots use a compact two-column layout on narrow phones and three columns on larger phones.
- Heavy backdrop blur is disabled on mobile to reduce GPU/compositing cost while retaining the dark premium visual language.
- Form, slots and primary action are full-width and usable without horizontal scrolling.
- Visible keyboard focus states and reduced-motion support are included.

### WashDesk shared Android / Windows UI
- Added a shared usability layer for the Capacitor Android WebView and Electron Windows application.
- Strong keyboard focus indication, touch target sizing, clearer mobile page spacing, scroll-safe tables and constrained modal heights.
- Existing business logic and the shared Supabase contract were not changed by these visual-only additions.

## Performance strategy
- Same brand identity and visual quality across desktop and mobile; not the same rendering workload.
- Desktop may load the interactive GLB when the showroom nears the viewport.
- Mobile prioritizes poster/static photography, defers WebGL until the showroom is visible, and never blocks booking controls on model readiness.
- Booking route contains no 3D runtime dependency.
- Avoid loading large 3D assets on the first viewport or while a customer is entering booking details.
- Future model asset delivery should use an optimized GLB, compressed textures (KTX2 where supported), geometry compression (Meshopt/Draco as appropriate), CDN caching and a versioned asset URL.

## Required device acceptance before production
- Android low/mid-range phone on mobile data with Save-Data enabled.
- Android phone with <=2 GB reported device memory where available.
- iPhone Safari and Android Chrome booking form.
- Desktop Chrome/Edge 3D orbit, camera presets, fullscreen and rotation.
- Reduced-motion browser setting.
- WebGL disabled / unsupported fallback.
- Slow 3G throttling: booking controls must remain responsive while 3D is deferred.
- Verify no horizontal overflow at 320px, 360px, 390px, 430px widths.
- Verify booking submit duplicate guard, slot refresh, pending status and error recovery against live booking API.

## Not yet claimed complete
- Custom photorealistic Prime Auto Care-owned 3D vehicle model.
- Complete 20-screen Android/Windows visual redesign.
- Full invoice/outstanding PDF redesign and cross-platform visual parity.
- Physical-device performance profiling and booking acceptance evidence.
- Production Vercel deployment and signed release APK/EXE.
