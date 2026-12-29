<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

/*
|--------------------------------------------------------------------------
| HEXAGON BACKGROUND
|--------------------------------------------------------------------------
|
| This component creates an interactive hexagonal background using
| the HTML Canvas API.
|
| Vue handles:
| - Mounting the component
| - Accessing the canvas element
| - Cleaning up when the component is removed
|
| Canvas handles:
| - Drawing the hexagons
| - Animating their brightness
| - Mouse interactions
| - Click ripple effects
|
| Most customization options are grouped below.
|
*/

/*
|--------------------------------------------------------------------------
| 1. CUSTOMIZATION SETTINGS
|--------------------------------------------------------------------------
|
| You can safely change the values in this section.
|
| These settings control:
| - Hexagon size and spacing
| - Mouse interaction
| - Animation speed
| - Glow intensity
| - Ripple effects
|
*/

const CONFIG = {
  /*
  |----------------------------------------------------------------------
  | HEXAGON GRID
  |----------------------------------------------------------------------
  */

  // Radius of each hexagon in pixels.
  //
  // Smaller values create more hexagons.
  // Larger values create fewer, larger hexagons.
  //
  // Suggested values:
  // 20 = small
  // 38 = original design
  // 45 = slightly larger
  // 60 = large

  hexagonSize: 38,

  // Space between neighboring hexagons.
  //
  // 0 = hexagons touch
  // 3 = original spacing
  // 8 = more separation
  //
  // The grid spacing is calculated automatically
  // from hexagonSize and hexagonGap.

  hexagonGap: 3,

  /*
  |----------------------------------------------------------------------
  | MOUSE HOVER
  |----------------------------------------------------------------------
  */

  // Radius around the mouse pointer that illuminates hexagons.
  //
  // 80 = small glow area
  // 155 = original design
  // 250 = larger glow area
  // 400 = very large glow area

  hoverRadius: 155,

  // How quickly hexagons become illuminated.
  //
  // Higher values = faster illumination.
  //
  // 0.1 = slow
  // 0.24 = original
  // 0.5 = fast
  // 1 = instant

  glowIncreaseSpeed: 0.24,

  // How quickly hexagons fade after the pointer moves away.
  //
  // Smaller values create longer glowing trails.
  //
  // 0.015 = long trail
  // 0.045 = original
  // 0.1 = short trail
  // 0.3 = very fast fade

  glowFadeSpeed: 0.045,

  /*
  |----------------------------------------------------------------------
  | AMBIENT ANIMATION
  |----------------------------------------------------------------------
  */

  // Enables subtle illumination even when the mouse isn't moving.

  ambientAnimation: true,

  // Speed of the ambient animation.
  //
  // Smaller values = slower animation.
  //
  // 0.0002 = very slow
  // 0.00045 = original
  // 0.001 = faster

  ambientSpeed: 0.00045,

  // Maximum brightness contributed by ambient animation.
  //
  // 0 = disabled
  // 0.1 = very subtle
  // 0.2 = original
  // 0.5 = much brighter

  ambientIntensity: 0.2,

  // Controls how selective the ambient illumination is.
  //
  // Higher values mean fewer hexagons glow strongly
  // at the same time.
  //
  // 3 = broad illumination
  // 9 = original
  // 15 = more selective

  ambientSharpness: 9,

  /*
  |----------------------------------------------------------------------
  | CLICK RIPPLE
  |----------------------------------------------------------------------
  */

  // Enables the expanding illumination ring when clicking.

  clickRipple: true,

  // Speed at which the ripple expands.
  //
  // Measured in pixels per second.
  //
  // 180 = slow
  // 360 = original
  // 600 = fast

  rippleSpeed: 360,

  // How long the ripple lasts, in milliseconds.
  //
  // 800 = short
  // 1300 = original
  // 2000 = long

  rippleDuration: 1300,

  // Thickness of the illuminated ripple ring.
  //
  // Larger values illuminate more hexagons.

  rippleWidth: 65,

  /*
  |----------------------------------------------------------------------
  | VISUAL APPEARANCE
  |----------------------------------------------------------------------
  */

  // Width of the hexagon outline when not illuminated.

  baseLineWidth: 1,

  // Additional outline width at maximum brightness.

  glowLineWidth: 1.3,

  // Maximum strength of the hexagon fill.

  fillOpacity: 0.13,

  // Default outline opacity in dark mode.

  darkOutlineOpacity: 0.15,

  // Default outline opacity in light mode.

  lightOutlineOpacity: 0.19,

  // How much illumination increases outline opacity.

  glowOutlineOpacity: 0.62,

  // Strength of the glow shadow.
  //
  // 0 = no shadow
  // 12 = subtle
  // 22 = original
  // 40 = strong

  shadowBlur: 22,

  /*
  |----------------------------------------------------------------------
  | PERFORMANCE
  |----------------------------------------------------------------------
  */

  // Minimum time between drawing updates.
  //
  // 16 = approximately 60 FPS
  // 30 = approximately 33 FPS (original)
  // 50 = approximately 20 FPS
  //
  // Lower values create smoother animation but require more work.

  frameInterval: 30,

  // Maximum device pixel ratio used by the canvas.
  //
  // Higher values improve sharpness on high-resolution screens,
  // but require more memory and drawing work.

  maxPixelRatio: 2,
}

/*
|--------------------------------------------------------------------------
| 2. VUE REFERENCES
|--------------------------------------------------------------------------
|
| The canvas ref connects this JavaScript code to the
| <canvas> element in the template.
|
| Initially, canvas.value is null.
|
| Once Vue mounts the component, canvas.value contains
| the actual HTMLCanvasElement.
|
*/

const canvas = ref(null)

// Stores the cleanup function created during onMounted().
//
// We initialize it as an empty function so it is always safe to call.

let cleanup = () => {}

/*
|--------------------------------------------------------------------------
| 3. COMPONENT INITIALIZATION
|--------------------------------------------------------------------------
|
| onMounted() runs after Vue inserts the component into the DOM.
|
| We must wait until this point because the canvas element
| doesn't exist before the component is mounted.
|
*/

onMounted(() => {
  /*
  |----------------------------------------------------------------------
  | 3.1 GET DOM ELEMENTS
  |----------------------------------------------------------------------
  */

  // The actual HTML canvas element.

  const el = canvas.value

  // Find the surrounding page container.
  //
  // Your App.vue contains:
  //
  // <div id="page" class="page">
  //
  // This is important because we want the background
  // to cover the entire landing page.

  const page = el.closest('.page')

  // Get the 2D drawing context.
  //
  // The context provides functions such as:
  //
  // ctx.beginPath()
  // ctx.moveTo()
  // ctx.lineTo()
  // ctx.fill()
  // ctx.stroke()

  const ctx = el.getContext('2d')

  // If Canvas 2D is unavailable, do not initialize the animation.
  // The rest of the landing page can still render normally.

  if (!page || !ctx) return

  // Check the visitor's reduced-motion preference.
  //
  // When reduced motion is enabled, we'll display
  // a static hexagonal grid instead of animating it.

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')

  /*
  |----------------------------------------------------------------------
  | 3.2 INTERACTION STATE
  |----------------------------------------------------------------------
  */

  // Stores the mouse position relative to the page.
  //
  // Initially, the pointer is positioned far outside
  // the visible canvas so no hexagons react to it.

  const pointer = {
    x: -9999,
    y: -9999,
  }

  // Stores all currently active click ripples.

  const ripples = []

  // Stores the generated hexagon cells.
  //
  // Each cell contains:
  //
  // x    = horizontal position
  // y    = vertical position
  // e    = current illumination intensity
  // seed = random ambient animation offset

  let cells = []

  // Canvas dimensions in CSS pixels.

  let width = 0
  let height = 0

  // ID of the scheduled animation frame.
  //
  // We use this to cancel the animation during cleanup.

  let animationFrame = 0

  // Timestamp of the previous drawing update.

  let lastFrame = 0

  /*
  |----------------------------------------------------------------------
  | 3.3 GRID SPACING
  |----------------------------------------------------------------------
  |
  | These values are calculated automatically from CONFIG.
  |
  | This means changing hexagonSize or hexagonGap
  | automatically adjusts the entire grid.
  |
  */

  const size = CONFIG.hexagonSize

  // Effective radius including spacing.

  const spacing = size + CONFIG.hexagonGap

  // Horizontal distance between neighboring columns.
  //
  // For pointy/staggered hexagon grids:
  //
  // stepX = 1.5 × radius

  const stepX = 1.5 * spacing

  // Vertical distance between neighboring rows.
  //
  // sqrt(3) is approximately 1.732.

  const stepY = Math.sqrt(3) * spacing

  /*
  |--------------------------------------------------------------------------
  | 4. DRAW A HEXAGON PATH
  |--------------------------------------------------------------------------
  |
  | This function calculates the six corners of one hexagon.
  |
  | Parameters:
  |
  | x = center position horizontally
  | y = center position vertically
  |
  | A hexagon has six corners separated by 60 degrees.
  |
  | JavaScript uses radians:
  |
  | Math.PI / 3 = 60 degrees
  |
  */

  function drawHexagonPath(x, y) {
    // Start a new drawing path.

    ctx.beginPath()

    // Calculate six corners.

    for (let i = 0; i < 6; i++) {
      // Angle of the current corner.

      const angle = (i * Math.PI) / 3

      // Calculate the corner's horizontal coordinate.

      const pointX = x + Math.cos(angle) * size

      // Calculate the corner's vertical coordinate.

      const pointY = y + Math.sin(angle) * size

      // Move to the first corner without drawing.

      if (i === 0) {
        ctx.moveTo(pointX, pointY)
      }

      // Draw lines to the remaining corners.
      else {
        ctx.lineTo(pointX, pointY)
      }
    }

    // Connect the final corner to the first.

    ctx.closePath()
  }

  /*
  |--------------------------------------------------------------------------
  | 5. GENERATE THE HEXAGON GRID
  |--------------------------------------------------------------------------
  |
  | This function:
  |
  | 1. Measures the page.
  | 2. Resizes the canvas.
  | 3. Calculates how many hexagons are needed.
  | 4. Generates their positions.
  | 5. Draws the initial frame.
  |
  | It runs when the component mounts and when the
  | surrounding page changes size.
  |
  */

  function resize() {
    // Get the current dimensions of the page.

    const rect = page.getBoundingClientRect()

    width = rect.width
    height = rect.height

    // Determine the canvas resolution.
    //
    // High-resolution displays benefit from a larger
    // internal canvas resolution.
    //
    // We limit it using maxPixelRatio for performance.

    const pixelRatio = Math.min(window.devicePixelRatio || 1, CONFIG.maxPixelRatio)

    // Set the internal canvas dimensions.
    //
    // These are actual drawing pixels, not CSS pixels.

    el.width = Math.round(width * pixelRatio)
    el.height = Math.round(height * pixelRatio)

    // Scale drawing coordinates so our calculations
    // can continue using normal CSS pixel dimensions.

    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

    // Clear the previous grid.

    cells = []

    // Calculate the number of columns required.

    const columns = Math.ceil(width / stepX) + 1

    // Calculate the number of rows required.

    const rows = Math.ceil(height / stepY) + 1

    // Generate the grid.
    //
    // Starting at -1 adds extra cells outside
    // the visible area to cover the edges.

    for (let column = -1; column < columns; column++) {
      for (let row = -1; row < rows; row++) {
        // Horizontal position.

        const x = column * stepX

        // Odd columns are shifted vertically
        // by half the row spacing.
        //
        // This creates the honeycomb arrangement.

        const offset = column % 2 !== 0 ? stepY / 2 : 0

        const y = row * stepY + offset

        // Add the hexagon to the grid.

        cells.push({
          x,
          y,

          // Current brightness.
          // 0 = no illumination.
          // 1 = maximum illumination.

          e: 0,

          // Random animation phase.
          //
          // Prevents every hexagon from glowing
          // at exactly the same moment.

          seed: Math.random() * Math.PI * 2,
        })
      }
    }

    // Draw the newly generated grid.

    draw(performance.now())
  }

  /*
  |--------------------------------------------------------------------------
  | 6. DRAW THE COMPLETE BACKGROUND
  |--------------------------------------------------------------------------
  |
  | This is the main rendering function.
  |
  | It:
  |
  | 1. Clears the previous frame.
  | 2. Reads theme colors from CSS.
  | 3. Calculates illumination for each hexagon.
  | 4. Updates brightness.
  | 5. Draws fills, outlines, and glow.
  |
  */

  function draw(now) {
    // Remove the previous frame.
    //
    // Without this, old drawings would remain visible.

    ctx.clearRect(0, 0, width, height)

    /*
    |--------------------------------------------------------------------
    | 6.1 READ THEME COLORS
    |--------------------------------------------------------------------
    |
    | Colors are defined in style.css.
    |
    | Example:
    |
    | :root {
    |   --hex-stroke: 105,120,164;
    |   --hex-glow: 143,105,255;
    |   --hex-secondary: 71,211,211;
    | }
    |
    | Using CSS variables means the background
    | automatically adapts to dark/light themes.
    |
    */

    const styles = getComputedStyle(document.documentElement)

    const stroke = styles.getPropertyValue('--hex-stroke').trim()

    const glow = styles.getPropertyValue('--hex-glow').trim()

    const secondary = styles.getPropertyValue('--hex-secondary').trim()

    // Check the current theme.

    const light = document.documentElement.dataset.theme === 'light'

    /*
    |--------------------------------------------------------------------
    | 6.2 LOOP THROUGH EVERY HEXAGON
    |--------------------------------------------------------------------
    */

    for (const cell of cells) {
      /*
      |------------------------------------------------------------------
      | MOUSE DISTANCE
      |------------------------------------------------------------------
      */

      // Calculate the distance between the hexagon
      // and the current mouse position.

      const distance = Math.hypot(cell.x - pointer.x, cell.y - pointer.y)

      // Calculate the hover brightness.
      //
      // Hexagons close to the pointer become brighter.
      //
      // Brightness gradually decreases with distance.

      const hoverBrightness = Math.max(0, 1 - distance / CONFIG.hoverRadius)

      // Start with the hover brightness.

      let targetBrightness = hoverBrightness

      /*
      |------------------------------------------------------------------
      | AMBIENT ANIMATION
      |------------------------------------------------------------------
      */

      if (CONFIG.ambientAnimation && !motion.matches) {
        // Calculate a slowly changing wave.
        //
        // Position and random seed make each
        // hexagon behave slightly differently.

        const wave = Math.sin(
          now * CONFIG.ambientSpeed + cell.seed + cell.x * 0.008 + cell.y * 0.004,
        )

        // Suppress weak values so the ambient
        // animation remains selective.

        const ambientBrightness =
          Math.pow(Math.max(0, wave), CONFIG.ambientSharpness) * CONFIG.ambientIntensity

        // Use whichever brightness is stronger.

        targetBrightness = Math.max(targetBrightness, ambientBrightness)
      }

      /*
      |------------------------------------------------------------------
      | CLICK RIPPLE
      |------------------------------------------------------------------
      */

      if (!motion.matches) {
        for (const ripple of ripples) {
          // Calculate how old the ripple is in seconds.

          const age = (now - ripple.start) / 1000

          // Calculate the expanding ring radius.

          const radius = age * CONFIG.rippleSpeed

          // Calculate the distance between this hexagon
          // and the ripple's starting position.

          const rippleDistance = Math.hypot(cell.x - ripple.x, cell.y - ripple.y)

          // Illuminate hexagons close to the ring.

          const ringBrightness = Math.max(
            0,
            1 - Math.abs(rippleDistance - radius) / CONFIG.rippleWidth,
          )

          // Fade the ripple as it gets older.

          const fade = Math.max(0, 1 - (age * 1000) / CONFIG.rippleDuration)

          const rippleBrightness = ringBrightness * fade

          targetBrightness = Math.max(targetBrightness, rippleBrightness)
        }
      }

      /*
      |------------------------------------------------------------------
      | SMOOTH BRIGHTNESS TRANSITIONS
      |------------------------------------------------------------------
      */

      // Choose the transition speed.
      //
      // Hexagons illuminate quickly but fade slowly.
      //
      // Reduced-motion users receive an immediate update.

      const speed = motion.matches
        ? 1
        : targetBrightness > cell.e
          ? CONFIG.glowIncreaseSpeed
          : CONFIG.glowFadeSpeed

      // Gradually move the current brightness
      // toward the target brightness.

      cell.e += (targetBrightness - cell.e) * speed

      // Ensure brightness stays between 0 and 1.

      const brightness = Math.max(0, Math.min(1, cell.e))

      /*
      |------------------------------------------------------------------
      | DRAW HEXAGON FILL
      |------------------------------------------------------------------
      */

      drawHexagonPath(cell.x, cell.y)

      ctx.fillStyle = `rgba(
        ${glow},
        ${brightness * CONFIG.fillOpacity}
      )`

      ctx.fill()

      /*
      |------------------------------------------------------------------
      | DRAW HEXAGON OUTLINE
      |------------------------------------------------------------------
      */

      // Increase outline thickness with brightness.

      ctx.lineWidth = CONFIG.baseLineWidth + brightness * CONFIG.glowLineWidth

      // Base outline opacity depends on the theme.

      const baseOpacity = light ? CONFIG.lightOutlineOpacity : CONFIG.darkOutlineOpacity

      // Brighter cells receive more visible outlines.

      const outlineOpacity = baseOpacity + brightness * CONFIG.glowOutlineOpacity

      // Use the secondary color for illuminated cells.

      const outlineColor = brightness > 0.15 ? secondary : stroke

      ctx.strokeStyle = `rgba(
        ${outlineColor},
        ${outlineOpacity}
      )`

      ctx.stroke()

      /*
      |------------------------------------------------------------------
      | DRAW GLOW SHADOW
      |------------------------------------------------------------------
      */

      // Only draw the extra glow when brightness
      // exceeds a small threshold.
      //
      // This avoids unnecessary shadow rendering
      // for nearly invisible illumination.

      if (brightness > 0.12) {
        // Save the current canvas drawing settings.

        ctx.save()

        // Set the glow color.

        ctx.shadowColor = `rgba(
          ${glow},
          ${brightness * 0.8}
        )`

        // Control how soft and wide the glow appears.

        ctx.shadowBlur = brightness * CONFIG.shadowBlur

        // Draw the illuminated outline again.

        drawHexagonPath(cell.x, cell.y)

        ctx.strokeStyle = `rgba(
          ${glow},
          ${brightness * 0.45}
        )`

        ctx.stroke()

        // Restore previous drawing settings.
        //
        // Without this, the shadow settings would
        // affect other hexagons.

        ctx.restore()
      }
    }
  }

  /*
  |--------------------------------------------------------------------------
  | 7. ANIMATION LOOP
  |--------------------------------------------------------------------------
  |
  | requestAnimationFrame() schedules drawing updates.
  |
  | frameInterval controls how often we actually redraw.
  |
  | Example:
  |
  | 16ms = approximately 60 FPS
  | 30ms = approximately 33 FPS
  | 50ms = approximately 20 FPS
  |
  */

  function tick(now) {
    // Only redraw after the configured interval.

    if (now - lastFrame >= CONFIG.frameInterval) {
      lastFrame = now

      /*
      |------------------------------------------------------------------
      | REMOVE EXPIRED RIPPLES
      |------------------------------------------------------------------
      */

      for (let i = ripples.length - 1; i >= 0; i--) {
        const age = now - ripples[i].start

        if (age > CONFIG.rippleDuration) {
          ripples.splice(i, 1)
        }
      }

      // Draw the next frame.

      draw(now)
    }

    // Schedule another animation frame.

    animationFrame = requestAnimationFrame(tick)
  }

  /*
  |--------------------------------------------------------------------------
  | 8. MOUSE MOVEMENT
  |--------------------------------------------------------------------------
  |
  | This function updates the pointer coordinates.
  |
  | The pointer position is stored relative to the page,
  | rather than relative to the browser window.
  |
  */

  function move(event) {
    // Ignore touch movement.
    //
    // This prevents unwanted hover effects
    // while scrolling on mobile devices.

    if (event.pointerType === 'touch') {
      return
    }

    const rect = page.getBoundingClientRect()

    pointer.x = event.clientX - rect.left

    pointer.y = event.clientY - rect.top
  }

  /*
  |--------------------------------------------------------------------------
  | 9. POINTER LEAVE
  |--------------------------------------------------------------------------
  |
  | Move the pointer outside the visible canvas
  | when the user leaves the page container.
  |
  | This allows illuminated hexagons to fade away.
  |
  */

  function leave() {
    pointer.x = -9999
    pointer.y = -9999
  }

  /*
  |--------------------------------------------------------------------------
  | 10. CLICK RIPPLE
  |--------------------------------------------------------------------------
  |
  | When the user clicks the background,
  | create a new expanding ripple.
  |
  */

  function down(event) {
    // Exit if click ripples are disabled.

    if (!CONFIG.clickRipple) {
      return
    }

    // Respect reduced-motion preferences.

    if (motion.matches) {
      return
    }

    // Don't trigger a ripple when clicking
    // an interactive element.

    if (event.target.closest('a, button')) {
      return
    }

    // Get click coordinates relative to the page.

    const rect = page.getBoundingClientRect()

    // Add a new ripple.

    ripples.push({
      x: event.clientX - rect.left,

      y: event.clientY - rect.top,

      start: performance.now(),
    })
  }

  /*
  |--------------------------------------------------------------------------
  | 11. REDUCED-MOTION SUPPORT
  |--------------------------------------------------------------------------
  |
  | This function starts or stops animation based
  | on the visitor's accessibility preferences.
  |
  */

  function updateMotion() {
    // Stop any existing animation loop.

    cancelAnimationFrame(animationFrame)

    // Clear active ripples.

    ripples.length = 0

    if (motion.matches) {
      // Remove mouse illumination.

      leave()

      // Reset all hexagon brightness values.

      cells.forEach((cell) => {
        cell.e = 0
      })

      // Draw a static background.

      draw(performance.now())
    } else {
      // Start the animation loop.

      animationFrame = requestAnimationFrame(tick)
    }
  }

  /*
  |--------------------------------------------------------------------------
  | 12. REGISTER EVENT LISTENERS
  |--------------------------------------------------------------------------
  */

  // Watch the page dimensions.
  //
  // If the page changes size, regenerate the grid.

  const observer = new ResizeObserver(resize)

  observer.observe(page)

  // Track mouse movement.

  page.addEventListener('pointermove', move)

  // Detect when the pointer leaves the page.

  page.addEventListener('pointerleave', leave)

  // Detect clicks on the background.

  page.addEventListener('pointerdown', down)

  // Detect changes to reduced-motion preferences.

  motion.addEventListener('change', updateMotion)

  /*
  |--------------------------------------------------------------------------
  | 13. START THE BACKGROUND
  |--------------------------------------------------------------------------
  */

  // Generate the initial grid.

  resize()

  // Start animation if reduced motion is not enabled.

  updateMotion()

  /*
  |--------------------------------------------------------------------------
  | 14. CLEANUP
  |--------------------------------------------------------------------------
  |
  | Vue calls this function when the component is removed.
  |
  | It prevents:
  |
  | - Unnecessary animation frames
  | - Active resize observers
  | - Event listener leaks
  |
  */

  cleanup = () => {
    // Stop animation.

    cancelAnimationFrame(animationFrame)

    // Stop watching page size.

    observer.disconnect()

    // Remove pointer event listeners.

    page.removeEventListener('pointermove', move)

    page.removeEventListener('pointerleave', leave)

    page.removeEventListener('pointerdown', down)

    // Stop listening for accessibility preference changes.

    motion.removeEventListener('change', updateMotion)
  }
})

/*
|--------------------------------------------------------------------------
| 15. VUE COMPONENT CLEANUP
|--------------------------------------------------------------------------
|
| When Vue removes this component, call the cleanup function.
|
*/

onUnmounted(() => {
  cleanup()
})
</script>

<template>
  <!--
    The container is positioned behind the page content
    using the .hex-background class in style.css.

    aria-hidden="true" prevents assistive technologies
    from treating the decorative canvas as meaningful content.
  -->

  <div class="hex-background" aria-hidden="true">
    <!--
      Vue connects this element to the canvas ref
      declared at the top of the component.
    -->

    <canvas ref="canvas"></canvas>
  </div>
</template>
