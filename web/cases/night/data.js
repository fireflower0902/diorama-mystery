window.CASE = {
  id: 'night-shift',
  title: '새벽 2시 17분',
  tagline: '야간 편의점에서 사라진 입금 봉투. 카메라 속 손님은 아무것도 들고 나가지 않았다.',
  startRoom: 'nightshop',
  roomNames: { nightshop: '별밤24 · 매장' },
  dateLabel: '12월 3일 (목)',
  startClock: { h: 2, m: 24 },
  player: 'jisu',
  howto: '계산대와 택배 선반을 살펴보고 기록을 대조하자. 봉투의 행방을 알아내면 계산대 전화로 점장에게 알릴 수 있다.',
  intro: [
    { kicker: '02:24 · 별밤24', text: '야간 교대를 하러 도착했다. 인수인계용 입금 봉투가 계산대에서 사라졌다. 점장은 방금 나간 손님을 의심한다.' },
    { kicker: '한 가지 이상한 점', text: '손님은 빈손으로 나갔다. 그리고 02:17, 매장에서는 물건 하나가 택배 기사에게 인계됐다.' },
  ],
  evidence: {
    deposit: { title: '입금 봉투 작성 기록', src: '계산대 · 인수인계', note: '봉인번호 S-184. 오른쪽 위 모서리에 빨간 테이프를 붙였다.' },
    parcel: { title: '선반에 남은 반품 봉투', src: '택배 선반', note: '빨간 테이프가 없는 은색 봉투. 겉면에 반품 라벨 R-621이 붙어 있다.' },
    manifest: { title: '기사 인계 기록', src: '택배 단말기', note: '02:17에 R-621을 스캔해 집하함 3번으로 인계. 봉투가 아니라 라벨만 확인했다.' },
    footage: { title: '02:17 인계 영상', src: 'CCTV · 계산대', note: '기사가 택배 라벨을 스캔한 뒤, 옆의 빨간 테이프가 붙은 은색 봉투를 집하함 3번에 넣었다.' },
    customer: { title: '02:16 출입구 영상', src: 'CCTV · 출입구', note: '손님이 계산대에 손을 대지 않고 빈손으로 나갔다.' },
    pickup: { title: '집하함 확인 문자', src: '내 휴대폰 · 메시지', note: '집하함 3번은 후문에 보관 중이다. 점장 입회하에 열 수 있다.' },
  },
  evidenceGroups: [['계산대', '▤'], ['택배', '▣'], ['CCTV', '◉'], ['내 휴대폰', '▯']],
  timeline: {
    deposit: [['12/03 02:08', '입금 봉투 S-184 작성']],
    customer: [['12/03 02:16', '손님 퇴점']],
    manifest: [['12/03 02:17', '반품 라벨 R-621 스캔']],
    footage: [['12/03 02:17', '빨간 테이프가 붙은 봉투가 집하함 3번으로 이동']],
    pickup: [['12/03 02:19', '기사 문자 · 집하함 3번 후문 보관']],
  },
  people: [{ id: 'owner', name: '이정민', role: '별밤24 점장', fig: 'manager', claims: [['pickup', '집하함은 점장과 함께 확인할 수 있다.']] }],
  panels: T => ({
    phone: { title: '내 휴대폰', items: [['phone.msg', '메시지']] },
    records: { title: '택배 단말기', items: [['rec.handoff', '기사 인계 기록']] },
    cctv: { title: '매장 CCTV', items: T.cctv.map(cam => ['cctv.' + cam.id, cam.short]) },
  }),
  stage(has) {
    if (!has('deposit')) return 'deposit';
    if (!has('parcel') || !has('manifest')) return 'parcel';
    if (!has('footage')) return 'footage';
    if (!has('pickup')) return 'pickup';
    return 'final';
  },
  thoughts: {
    deposit: [{ t: '봉투 생김새부터 알아야 다른 기록에서 찾아낼 수 있어. 계산대 인수인계표를 보자.', target: 'shiftlog' }],
    parcel: [{ t: '스캔한 라벨과 실제로 가져간 봉투가 같은 물건이었을까? 택배 선반과 단말기를 확인하자.', target: 'parcel' }],
    footage: [{ t: '02:17에 스캔했다면, 그 시각 영상에서 기사가 실제로 집어 든 걸 볼 수 있겠어.', target: 'monitor' }],
    pickup: [{ t: '지금도 집하함을 열 수 있을까? 휴대폰에 기사 연락이 왔을지도 몰라.', target: 'phone' }],
    final: [{ t: '봉투를 들고 나간 사람보다 중요한 건 봉투가 들어간 집하함이야. 점장과 같이 확인하자.', target: 'callowner' }],
  },
  verdict: {
    kick: '02:24 이후 · 계산대 전화',
    title: '이정민 점장과 통화',
    start: 'check',
    endLabel: '인수인계표를 다시 쓴다',
    names: { me: '나', owner: '이정민 점장' },
    figs: { owner: 'manager' },
    truths: [['found', '집하함 3번에서 입금 봉투 S-184를 찾았다']],
    nodes: {
      check: {
        lines: [['owner', '손님 때문인 줄 알았는데. 봉투가 어디로 간 건지 알아냈어요?']],
        ask: 'evidence',
        prompt: '입금 봉투가 들어간 곳을 보여 주는 기록을 고른다.',
        accept: ['footage'],
        ok: 'confirm',
        no: 'retry',
      },
      retry: { lines: [['owner', '그걸로는 봉투가 어디로 갔는지 알기 어려워요. 물건을 옮기는 장면이 있는지 다시 봐 줄래요?']], close: '기록을 다시 살핀다' },
      confirm: {
        lines: [['owner', '빨간 테이프면 내가 붙인 거예요. 집하함 3번이 아직 후문에 있어요. 같이 열어 봅시다.'], ['narrator', '점장과 후문으로 나갔다. 집하함 맨 위에 빨간 테이프가 붙은 봉투가 있었다. 봉인번호는 S-184. 봉인도 온전했다.']],
        vres: { found: true },
        end: 'true',
      },
    },
  },
  endings: {
    true: { kind: '회수 완료', title: '새벽 2시 17분', slides: [
      '택배 단말기에는 반품을 보냈다고 남았다. 화면 속 기사는 그 옆의 봉투를 가져갔다. 기록은 스캔한 라벨까지만 기억했다.',
      '점장은 빈손으로 돌아간 손님 얘기를 인수인계표에서 지웠다. 다음 교대부터 입금 봉투는 계산대 서랍에 보관하기로 했다.',
    ] },
  },
};
