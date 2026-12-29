<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

/*
|--------------------------------------------------------------------------
| HEXAGON BACKGROUND
|--------------------------------------------------------------------------
|
| Interactive hexagonal background for the portfolio.
|
| Vue manages the component lifecycle.
| Canvas draws and animates the hexagons.
|
| Color scheme:
| - Normal hexagons: Spartan green
| - Hover illumination: Energy-shield cyan
| - Click ripple: Amber
|
| Most visual settings can be changed in CONFIG.
|
*/

/*
|--------------------------------------------------------------------------
| 1. TYPESCRIPT INTERFACES
|--------------------------------------------------------------------------
|
| These interfaces describe the structure of our data.
|
| TypeScript uses them to detect mistakes while developing.
|
*/

// Represents one hexagon in the grid.
interface HexagonCell {
  x: number
  y: number
  energy: number
  seed: number
}

// Represents the mouse position.
interface PointerPosition {
  x: number
  y: number
}

// Represents an expanding click ripple.
interface Ripple {
  x: number
  y: number
  start: number
}

/*
|--------------------------------------------------------------------------
| 2. CUSTOMIZATION SETTINGS
|--------------------------------------------------------------------------
|
| You can safely change these values.
|
| HEXAGON GRID
| hexagonSize: Radius of each hexagon.
| hexagonGap: Space between neighboring hexagons.
|
| HOVER
| hoverRadius: Distance around the pointer that lights up.
| glowIncreaseSpeed: How quickly hexagons illuminate.
| glowFadeSpeed: How slowly they fade away.
|
| AMBIENT
| ambientAnimation: Enable/disable background illumination.
| ambientSpeed: Speed of ambient animation.
| ambientIntensity: Maximum ambient brightness.
|
| RIPPLE
| clickRipple: Enable/disable click ripples.
| rippleSpeed: Expansion speed in pixels per second.
| rippleDuration: Lifetime in milliseconds.
| rippleWidth: Thickness of the illuminated ring.
|
| APPEARANCE
| shadowBlur: Strength of the glow.
| fillOpacity: Brightness of illuminated hexagon fills.
|
*/

const CONFIG = {
  // Grid
  hexagonSize: 45,
  hexagonGap: 4,

  // Hover
  hoverRadius: 180,
  glowIncreaseSpeed: 0.3,
  glowFadeSpeed: 0.025,

  // Ambient animation
  ambientAnimation: true,
  ambientSpeed: 0.00025,
  ambientIntensity: 0.12,
  ambientSharpness: 9,

  // Click ripple
  clickRipple: true,
  rippleSpeed: 420,
  rippleDuration: 1400,
  rippleWidth: 65,

  // Appearance
  baseLineWidth: 1,
  glowLineWidth: 1.3,
  fillOpacity: 0.13,
  darkOutlineOpacity: 0.15,
  lightOutlineOpacity: 0.19,
  glowOutlineOpacity: 0.62,
  shadowBlur: 28,

  // Ripple appearance
  rippleFillOpacity: 0.18,
  rippleOutlineOpacity: 0.9,
  rippleShadowBlur: 30,

  // Performance
  frameInterval: 30,
  maxPixelRatio: 2,
}

/*
|--------------------------------------------------------------------------
| 3. VUE REFERENCES
|--------------------------------------------------------------------------
*/

// Reference to the HTML canvas.
//
// HTMLCanvasElement tells TypeScript what kind of
// element this reference will contain.
//
// null is necessary because the element does not exist
// until Vue mounts the component.

const canvas = ref<HTMLCanvasElement | null>(null)

// Cleanup function.
//
// Vue calls this when the component is removed.

let cleanup: () => void = () => {}

/*
|--------------------------------------------------------------------------
| 4. COMPONENT INITIALIZATION
|--------------------------------------------------------------------------
*/

onMounted(() => {
  // Get the actual canvas element.
  const el = canvas.value

  // Stop if the canvas is unavailable.
  if (!el) return

  // Find the surrounding page container.
  const page = el.closest<HTMLElement>('.page')

  if (!page) return

  // Get the Canvas 2D drawing context.
  const ctx = el.getContext('2d')

  if (!ctx) return

  /*
  |--------------------------------------------------------------------------
  | 5. ANIMATION STATE
  |--------------------------------------------------------------------------
  */

  // Check the user's reduced-motion preference.
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')

  // Mouse position.
  const pointer: PointerPosition = {
    x: -9999,
    y: -9999,
  }

  // Generated hexagons.
  let cells: HexagonCell[] = []

  // Active click ripples.
  const ripples: Ripple[] = []

  // Canvas dimensions.
  let width = 0
  let height = 0

  // Animation frame identifier.
  let animationFrame = 0

  // Previous drawing timestamp.
  let lastFrame = 0

  /*
  |--------------------------------------------------------------------------
  | 6. GRID SPACING
  |--------------------------------------------------------------------------
  |
  | Spacing is calculated automatically.
  |
  | Change hexagonSize or hexagonGap in CONFIG
  | instead of editing these calculations.
  |
  */

  const size = CONFIG.hexagonSize

  const spacing = CONFIG.hexagonSize + CONFIG.hexagonGap

  const stepX = 1.5 * spacing

  const stepY = Math.sqrt(3) * spacing

  /*
  |--------------------------------------------------------------------------
  | 7. DRAW A HEXAGON PATH
  |--------------------------------------------------------------------------
  |
  | A hexagon has six corners.
  |
  | Each corner is separated by 60 degrees.
  |
  | Math.PI / 3 represents 60 degrees in radians.
  |
  */

  function drawHexagonPath(x: number, y: number): void {
    if (!ctx) return

    ctx.beginPath()

    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3

      const pointX = x + Math.cos(angle) * size

      const pointY = y + Math.sin(angle) * size

      if (i === 0) {
        ctx.moveTo(pointX, pointY)
      } else {
        ctx.lineTo(pointX, pointY)
      }
    }

    ctx.closePath()
  }

  /*
  |--------------------------------------------------------------------------
  | 8. GENERATE THE HEXAGON GRID
  |--------------------------------------------------------------------------
  |
  | This function:
  |
  | 1. Measures the page.
  | 2. Resizes the canvas.
  | 3. Calculates the required hexagons.
  | 4. Generates their positions.
  |
  */

  function resize(): void {
    if (!ctx || !el || !page) return

    const rect = page.getBoundingClientRect()

    width = rect.width
    height = rect.height

    // Limit canvas resolution for performance.
    const pixelRatio = Math.min(window.devicePixelRatio || 1, CONFIG.maxPixelRatio)

    el.width = Math.round(width * pixelRatio)
    el.height = Math.round(height * pixelRatio)

    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

    // Clear the previous grid.
    cells = []

    const columns = Math.ceil(width / stepX) + 1

    const rows = Math.ceil(height / stepY) + 1

    for (let column = -1; column < columns; column++) {
      for (let row = -1; row < rows; row++) {
        // Shift odd columns vertically.
        //
        // This creates the honeycomb pattern.

        const offset = column % 2 !== 0 ? stepY / 2 : 0

        cells.push({
          x: column * stepX,
          y: row * stepY + offset,

          // Current hover/ambient brightness.
          energy: 0,

          // Random ambient animation phase.
          seed: Math.random() * Math.PI * 2,
        })
      }
    }

    draw(performance.now())
  }

  /*
  |--------------------------------------------------------------------------
  | 9. DRAW THE BACKGROUND
  |--------------------------------------------------------------------------
  |
  | This is the main rendering function.
  |
  | It draws:
  |
  | - Normal hexagons
  | - Hover illumination
  | - Ambient illumination
  | - Amber click ripples
  |
  | Ripple brightness is calculated separately.
  |
  | This prevents the ripple from changing
  | the normal hover and ambient colors.
  |
  */

  function draw(now: number): void {
    if (!ctx) return

    // Clear the previous frame.
    ctx.clearRect(0, 0, width, height)

    /*
    |----------------------------------------------------------------------
    | READ CSS THEME COLORS
    |----------------------------------------------------------------------
    */

    const styles = getComputedStyle(document.documentElement)

    const stroke = styles.getPropertyValue('--hex-stroke').trim()

    const glow = styles.getPropertyValue('--hex-glow').trim()

    const secondary = styles.getPropertyValue('--hex-secondary').trim()

    const rippleColor = styles.getPropertyValue('--hex-ripple').trim()

    const light = document.documentElement.dataset.theme === 'light'

    /*
    |----------------------------------------------------------------------
    | DRAW EACH HEXAGON
    |----------------------------------------------------------------------
    */

    for (const cell of cells) {
      /*
      |--------------------------------------------------------------------
      | HOVER BRIGHTNESS
      |--------------------------------------------------------------------
      */

      const distance = Math.hypot(cell.x - pointer.x, cell.y - pointer.y)

      const hoverBrightness = Math.max(0, 1 - distance / CONFIG.hoverRadius)

      let targetBrightness = hoverBrightness

      /*
      |--------------------------------------------------------------------
      | AMBIENT BRIGHTNESS
      |--------------------------------------------------------------------
      */

      if (CONFIG.ambientAnimation && !motion.matches) {
        const wave = Math.sin(
          now * CONFIG.ambientSpeed + cell.seed + cell.x * 0.008 + cell.y * 0.004,
        )

        const ambientBrightness =
          Math.pow(Math.max(0, wave), CONFIG.ambientSharpness) * CONFIG.ambientIntensity

        targetBrightness = Math.max(targetBrightness, ambientBrightness)
      }

      /*
      |--------------------------------------------------------------------
      | CLICK RIPPLE BRIGHTNESS
      |--------------------------------------------------------------------
      |
      | Ripple brightness is independent.
      |
      | It does not modify cell.energy.
      |
      */

      let rippleBrightness = 0

      if (!motion.matches) {
        for (const ripple of ripples) {
          const age = (now - ripple.start) / 1000

          const radius = age * CONFIG.rippleSpeed

          const rippleDistance = Math.hypot(cell.x - ripple.x, cell.y - ripple.y)

          const ringBrightness = Math.max(
            0,
            1 - Math.abs(rippleDistance - radius) / CONFIG.rippleWidth,
          )

          const fade = Math.max(0, 1 - (age * 1000) / CONFIG.rippleDuration)

          const currentRippleBrightness = ringBrightness * fade

          rippleBrightness = Math.max(rippleBrightness, currentRippleBrightness)
        }
      }

      /*
      |--------------------------------------------------------------------
      | SMOOTH NORMAL ILLUMINATION
      |--------------------------------------------------------------------
      */

      const speed = motion.matches
        ? 1
        : targetBrightness > cell.energy
          ? CONFIG.glowIncreaseSpeed
          : CONFIG.glowFadeSpeed

      cell.energy += (targetBrightness - cell.energy) * speed

      const brightness = Math.max(0, Math.min(1, cell.energy))

      /*
      |--------------------------------------------------------------------
      | DRAW NORMAL HEXAGON
      |--------------------------------------------------------------------
      */

      drawHexagonPath(cell.x, cell.y)

      ctx.fillStyle = `rgba(
        ${glow},
        ${brightness * CONFIG.fillOpacity}
      )`

      ctx.fill()

      ctx.lineWidth = CONFIG.baseLineWidth + brightness * CONFIG.glowLineWidth

      const baseOpacity = light ? CONFIG.lightOutlineOpacity : CONFIG.darkOutlineOpacity

      const outlineOpacity = baseOpacity + brightness * CONFIG.glowOutlineOpacity

      const outlineColor = brightness > 0.15 ? secondary : stroke

      ctx.strokeStyle = `rgba(
        ${outlineColor},
        ${outlineOpacity}
      )`

      ctx.stroke()

      /*
      |--------------------------------------------------------------------
      | NORMAL CYAN GLOW
      |--------------------------------------------------------------------
      */

      if (brightness > 0.12) {
        ctx.save()

        ctx.shadowColor = `rgba(
          ${glow},
          ${brightness * 0.8}
        )`

        ctx.shadowBlur = brightness * CONFIG.shadowBlur

        drawHexagonPath(cell.x, cell.y)

        ctx.strokeStyle = `rgba(
          ${glow},
          ${brightness * 0.45}
        )`

        ctx.stroke()

        ctx.restore()
      }

      /*
      |--------------------------------------------------------------------
      | AMBER CLICK RIPPLE
      |--------------------------------------------------------------------
      |
      | Drawn as an additional layer.
      |
      | Does not change the normal glow color.
      |
      */

      if (rippleBrightness > 0.01) {
        ctx.save()

        drawHexagonPath(cell.x, cell.y)

        // Amber fill.
        ctx.fillStyle = `rgba(
          ${rippleColor},
          ${rippleBrightness * CONFIG.rippleFillOpacity}
        )`

        ctx.fill()

        // Amber outline.
        ctx.lineWidth = CONFIG.baseLineWidth + rippleBrightness * 2

        ctx.strokeStyle = `rgba(
          ${rippleColor},
          ${rippleBrightness * CONFIG.rippleOutlineOpacity}
        )`

        // Amber glow.
        ctx.shadowColor = `rgba(
          ${rippleColor},
          ${rippleBrightness * 0.8}
        )`

        ctx.shadowBlur = rippleBrightness * CONFIG.rippleShadowBlur

        ctx.stroke()

        ctx.restore()
      }
    }
  }

  /*
  |--------------------------------------------------------------------------
  | 10. ANIMATION LOOP
  |--------------------------------------------------------------------------
  */

  function tick(now: number): void {
    if (now - lastFrame >= CONFIG.frameInterval) {
      lastFrame = now

      for (let i = ripples.length - 1; i >= 0; i--) {
        // Get the ripple at the current index.
        const ripple = ripples[i]

        // TypeScript requires us to verify it exists.
        if (!ripple) continue

        // Calculate how long the ripple has existed.
        const age = now - ripple.start

        // Remove expired ripples.
        if (age > CONFIG.rippleDuration) {
          ripples.splice(i, 1)
        }
      }

      draw(now)
    }

    animationFrame = requestAnimationFrame(tick)
  }

  /*
  |--------------------------------------------------------------------------
  | 11. POINTER MOVEMENT
  |--------------------------------------------------------------------------
  */

  function move(event: PointerEvent): void {
    if (!page) return

    // Ignore touch movement to avoid unwanted
    // hover effects while scrolling.
    if (event.pointerType === 'touch') return

    const rect = page.getBoundingClientRect()

    pointer.x = event.clientX - rect.left
    pointer.y = event.clientY - rect.top
  }

  /*
  |--------------------------------------------------------------------------
  | 12. POINTER LEAVE
  |--------------------------------------------------------------------------
  */

  function leave(): void {
    pointer.x = -9999
    pointer.y = -9999
  }

  /*
  |--------------------------------------------------------------------------
  | 13. CLICK RIPPLE
  |--------------------------------------------------------------------------
  */

  function down(event: PointerEvent): void {
    if (!page) return

    if (!CONFIG.clickRipple) return

    if (motion.matches) return

    // Don't trigger ripples when clicking buttons or links.
    if (event.target instanceof Element && event.target.closest('a, button')) {
      return
    }

    const rect = page.getBoundingClientRect()

    ripples.push({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      start: performance.now(),
    })
  }

  /*
  |--------------------------------------------------------------------------
  | 14. REDUCED-MOTION SUPPORT
  |--------------------------------------------------------------------------
  */

  function updateMotion(): void {
    cancelAnimationFrame(animationFrame)

    ripples.length = 0

    if (motion.matches) {
      leave()

      cells.forEach((cell) => {
        cell.energy = 0
      })

      draw(performance.now())
    } else {
      animationFrame = requestAnimationFrame(tick)
    }
  }

  /*
  |--------------------------------------------------------------------------
  | 15. REGISTER EVENT LISTENERS
  |--------------------------------------------------------------------------
  */

  const observer = new ResizeObserver(resize)

  observer.observe(page)

  page.addEventListener('pointermove', move)
  page.addEventListener('pointerleave', leave)
  page.addEventListener('pointerdown', down)

  motion.addEventListener('change', updateMotion)

  // Generate the grid and start the animation.
  resize()
  updateMotion()

  /*
  |--------------------------------------------------------------------------
  | 16. CLEANUP
  |--------------------------------------------------------------------------
  */

  cleanup = (): void => {
    cancelAnimationFrame(animationFrame)

    observer.disconnect()

    page.removeEventListener('pointermove', move)
    page.removeEventListener('pointerleave', leave)
    page.removeEventListener('pointerdown', down)

    motion.removeEventListener('change', updateMotion)
  }
})

/*
|--------------------------------------------------------------------------
| 17. VUE CLEANUP
|--------------------------------------------------------------------------
*/

onUnmounted(() => {
  cleanup()
})
</script>

<template>
  <!--
    Decorative background.

    aria-hidden prevents screen readers from treating
    the canvas as meaningful page content.
  -->

  <div class="hex-background" aria-hidden="true">
    <canvas ref="canvas"></canvas>
  </div>
</template>
