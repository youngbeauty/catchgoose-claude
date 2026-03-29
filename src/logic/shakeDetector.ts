type ShakeCallback = () => void

const SHAKE_THRESHOLD = 15
const SHAKE_COOLDOWN = 1000

let lastShakeTime = 0
let callback: ShakeCallback | null = null
let listening = false

function handleMotion(event: DeviceMotionEvent) {
  const acc = event.accelerationIncludingGravity
  if (!acc || !callback) return

  const total = Math.sqrt(
    (acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2
  )

  if (Math.abs(total - 9.8) > SHAKE_THRESHOLD) {
    const now = Date.now()
    if (now - lastShakeTime > SHAKE_COOLDOWN) {
      lastShakeTime = now
      callback()
    }
  }
}

export async function requestShakePermission(): Promise<boolean> {
  const DME = DeviceMotionEvent as any
  if (typeof DME.requestPermission === 'function') {
    try {
      const result = await DME.requestPermission()
      return result === 'granted'
    } catch {
      return false
    }
  }
  return true
}

export function startShakeDetector(onShake: ShakeCallback) {
  callback = onShake
  if (!listening) {
    window.addEventListener('devicemotion', handleMotion)
    listening = true
  }
}

export function stopShakeDetector() {
  callback = null
  if (listening) {
    window.removeEventListener('devicemotion', handleMotion)
    listening = false
  }
}

export function isDeviceMotionSupported(): boolean {
  return 'DeviceMotionEvent' in window
}
