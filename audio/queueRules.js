// 대기열 규칙 (순수 함수) — useSmartPlayer 가 사용
// React/Howler 와 분리해 두어 Node 에서도 바로 테스트할 수 있다.

/**
 * 손님 요청곡 끼우기: '현재 곡 다음 순서'에 넣는다.
 * - 기존 대기열은 그대로 유지하고 한 칸씩 뒤로 밀린다.
 * - 요청곡이 연달아 들어오면 먼저 온 요청이 먼저 재생되도록,
 *   맨 앞에 이미 있는 요청곡들 바로 뒤에 넣는다.
 */
export function insertNext(queue, track) {
  let idx = 0;
  while (idx < queue.length && queue[idx].requested) idx += 1;
  const next = [...queue];
  next.splice(idx, 0, { ...track, requested: true });
  return next;
}

/**
 * '전체 재구성': 아직 재생하지 않은 대기열을 통째로 새 곡들로 바꾼다.
 * 지금 재생 중인 곡은 대기열에 없으므로 영향을 받지 않는다 (끝까지 재생 후 새 대기열로 넘어감).
 */
export function replaceQueue(_queue, tracks) {
  return (tracks || []).map((t) => ({ ...t, requested: true }));
}

/**
 * 출력 볼륨 상한: 0~1 범위의 요청 볼륨을 maxVolume 이하로 자른다.
 */
export function capVolume(volume, maxVolume) {
  const v = Number.isFinite(volume) ? volume : 0;
  const max = Number.isFinite(maxVolume) ? maxVolume : 1;
  return Math.min(Math.max(v, 0), Math.min(Math.max(max, 0), 1));
}
