# Art direction for an inspectable scene

## Block out the resting frame

Draw the subject at its final display size in flat silhouette. Pick the view that separates the two parts a person needs to distinguish. In the pump, an oblique view reveals the impeller eye and the offset between casing and drive. A suction-end view answers a different question about the vane pattern. Keep named views for both. On a phone, frame the object again before shrinking labels. Put details that require zoom in the inspector.

Add material cues in order of what they explain. A narrow bevel catches a highlight at a machined edge. Rough cast metal returns a broad highlight. A cut face needs a readable boundary that follows the cut plane. Light the assembly so its silhouette reads against the background, then check that highlights on a selected part still leave its shape visible. Use similar lighting across views so a change of camera cannot be mistaken for a change of material or equipment state.

## Choreograph one inspection

Storyboard three stills: the initial state, the instant of selection and the result the person needs to read. Keep a landmark in frame across all three. In an exploded assembly, separate pieces along their real assembly axes. Move the identification mark with the selected part. Let the user return to the assembled position. If opening the inspector shifts the viewport, recompute the camera framing around that landmark.

Set motion duration for the event being represented. A route replay uses its observation clock. A camera transition uses elapsed display time and ends at a definite preset. A slow demonstration rotor uses a declared visual scale, so a viewer can inspect its vanes at an otherwise unreadable speed. Stop descriptive motion when the observation cannot support it. Keep the final frame and readout useful when a viewer requests reduced motion.

## Transfer the method to a different subject

Consider a delivery moving between two terminals. The main question is where the last position fix occurred. Use the actual route geometry, a labelled terminal as a landmark and a solid marker for the fix. A playback cursor can interpolate between observations when the timestamps and path support it. Identify that intermediate position as modeled. Leave a time gap open when the route between fixes is unknown. On selection, retain the map extent and expose the observation time in a keyboard-accessible details panel.

Test one deliberate change. Move the second fix farther down the same route at the same timestamp. The marker should travel farther in the same replay interval. The first terminal should stay fixed. Then remove the second fix. The last reported marker should stay at its known position. Capture those frames plus one narrow-screen frame to judge both the picture and its claim.

## Inspect the first frame and the idle cost

View the finished scene at normal zoom, in grayscale and with motion paused. Can you identify the subject, the selected part and its state without reading the whole panel? Follow a highlight across a curved surface and check whether thin outlines, labels and cut edges survive the actual pixel density. Reframe when foreground components hide the mechanism you need to explain.

Profile a representative device while idle, while dragging, and after hiding and restoring the tab. Record viewport, renderer, frame timing and what action you exercised. Cache static geometry, cap render pixel density to what the target can sustain, and render on demand when motion is paused. Where 3D cannot initialize, keep part selection, dimensions and a still diagram available. Review the fallback as a deliverable in its own right.
