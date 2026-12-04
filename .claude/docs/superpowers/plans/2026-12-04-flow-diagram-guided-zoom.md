# Flow diagram: guided zoom to the current step

## Goal

When a reader picks a step, the map zooms to the parts, edges and badge that step uses. The whole
flow shows the whole map. React Flow stays out; the map stays one server-rendered SVG.

## Decisions

- **Transform an inner `<g>`, not the `viewBox`.** `app/global.css` sizes the `<svg>` from
  `--map-ratio`, so the outer `viewBox` and the element size never change. The zoom keeps the map's
  aspect ratio, so the view is always a scaled copy of the full map.
- **Server render is unchanged.** The first render is the whole flow, so the transform is the
  identity and the page works without JavaScript.
- **On by default, with a toggle.** A button left of full screen, "Zoom to each step" (`aria-pressed`),
  turns it off and on. The fixed-map commit chose a map that always shows every part so readers keep
  their bearings; the toggle keeps that option one click away. Flipping the default is one line.
- **Zoom limits.** At most 1.8x, so 14-unit titles stay readable without looking blown up, and the
  view never leaves the map's edges (clamped), so no empty space shows.
- **Phones.** When the map frame scrolls sideways, the step must fit the part of the map the frame
  shows (`visible`, measured with a `ResizeObserver`). A phone page then stays near 1x and keeps
  its sideways scroll; full screen on a phone, where the map draws small, still zooms.
- **Motion.** CSS `transition` on `transform`, 500ms, off under `prefers-reduced-motion`
  (`motion-safe:` utilities, matching `motionDuration()`).

## What changes

1. `components/widgets/FlowDiagram/zoom.ts` (new, pure): `stepFocus()` collects the boxes the
   current step uses (lit parts, current edges' route points and label chips, the step's badge);
   `zoomView()` turns that box into `{ x, y, scale }`; `toView()` projects a map point through it; `partsBox()` is the box around some parts.
2. `MapCanvas.tsx`: takes a `view` prop and wraps its content in a `<g data-map-zoom>` with the
   transform.
3. `FlowDiagram.tsx`: holds the toggle state, computes the view, adds the toggle button, places the
   component card using the projected part position, and scrolls to the projected focus box instead
   of reading `getBoundingClientRect()` mid-transition.
4. Tests: `scripts/flow-diagram/zoom.test.ts` for the pure maths; a browser test that a step zooms
   in, the whole flow and the toggle return to scale 1, and lit parts stay on screen.

## Out of scope

Free pan and zoom (wheel, pinch, drag). `d3-zoom` is already a dependency if we want it later.
