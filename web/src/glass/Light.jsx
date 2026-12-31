import { ShaderGradient, ShaderGradientCanvas } from '@shadergradient/react'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'

// The light changes so slowly that ten pictures in a second are enough. While the tab is hidden there are none.
function Slowly({ onFirst }) {
  const { setFrameloop, invalidate } = useThree(), drawn = useRef(0)
  useEffect(() => {
    setFrameloop('demand')
    const turn = setInterval(() => { if (!document.hidden) invalidate() }, 100)
    return () => clearInterval(turn)
  }, [setFrameloop, invalidate])
  useFrame(() => { if (++drawn.current === 3) onFirst() })
  return null
}

// Black adds nothing to the picture behind it, everything else is added as light. Few points are enough, because it has no edges.
// The light type "3d" needs no picture of a surrounding, so nothing is asked from anywhere.
export default function Light({ onFirst }) {
  return (
    <ShaderGradientCanvas pixelDensity={0.3} fov={10} pointerEvents="none" lazyLoad={false} powerPreference="low-power">
      <ShaderGradient control="props" type="waterPlane" animate="on" lightType="3d" envPreset="city" brightness={1.9} grain="off" reflection={0} enableTransition={false}
        color1="#38291f" color2="#57462b" color3="#ffcf8a" uTime={0} uSpeed={0.05} uStrength={0.9} uDensity={2.4}
        cDistance={10.4} cPolarAngle={90} cAzimuthAngle={0} positionX={0} positionY={0} positionZ={0} rotationX={0} rotationY={0} rotationZ={0} />
      <Slowly onFirst={onFirst} />
    </ShaderGradientCanvas>
  )
}
