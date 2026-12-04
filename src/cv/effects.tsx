import { useRef, type ReactNode } from "react";
import { useInView } from "motion/react";
import CountUp from "../components/reactbits/CountUp/CountUp";
import SplitFlapText from "../components/reactbits/SplitFlapText/SplitFlapText";
import ElectricBorder from "../components/reactbits/ElectricBorder/ElectricBorder";
import TiltedCard from "../components/reactbits/TiltedCard/TiltedCard";
import type { Stat } from "../data/facts";

/** A headline number that counts up once it scrolls into view. */
export function StatNumber({ stat }: { stat: Stat }) {
  return (
    <CountUp
      to={stat.value}
      decimals={stat.decimals}
      prefix={stat.prefix}
      suffix={stat.suffix}
      separator={stat.separator}
      duration={1.6}
      easing="expo"
      className="stat-number"
    />
  );
}

/**
 * A result like "2ND OF 418" that flips in like a departure board, but only once it's on screen,
 * so it isn't over before anyone sees it. Screen readers get the plain text.
 */
export function FlapResult({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const upper = text.toUpperCase();
  return (
    <span ref={ref} className="flap-result">
      <span className="sr-only">{text}</span>
      <SplitFlapText
        aria-hidden="true"
        words={[inView ? upper : " ".repeat(upper.length)]}
        padTo={upper.length}
        loop={false}
        fontSize="1em"
        gap={2}
        tileRadius={3}
        tileColor="#08241a"
        textColor="#e9c46a"
        flipsPerChar={6}
        stagger={0.05}
        order="left"
      />
    </span>
  );
}

/** One electric frame, kept for the 1st-place win so it still means something. */
export function GoldSpark({ children }: { children: ReactNode }) {
  return (
    <ElectricBorder color="#e9c46a" borderRadius={10} chaos={0.4} strands={2} glow={0.5} intensity={0.7} arcs={0.6}>
      {children}
    </ElectricBorder>
  );
}

/** A project card that tilts toward the cursor, like a playing card picked up off the table. */
export function TiltCard({ children }: { children: ReactNode }) {
  return (
    <TiltedCard
      className="tilt"
      containerWidth="100%"
      containerHeight="100%"
      imageWidth="100%"
      imageHeight="100%"
      rotateAmplitude={7}
      scaleOnHover={1.02}
      glare={0.25}
      shadow={0.25}
      showTooltip={false}
      gyroscope={false}
      intro={false}
      radius={10}
    >
      {children}
    </TiltedCard>
  );
}
