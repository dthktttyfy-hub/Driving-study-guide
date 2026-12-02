export function shouldAnimateFlip({ resumed, reduceMotion }: { resumed: boolean; reduceMotion: boolean }) {
  return !resumed && !reduceMotion
}