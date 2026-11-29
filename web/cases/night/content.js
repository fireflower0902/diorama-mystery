window.CONTENT = {
  phone: {
    threads: [{
      id: 'courier', name: '집하 기사', fig: 'detective', unread: 1, ev: 'pickup',
      msgs: [
        { who: '집하 기사', t: '02:18', text: '별밤24 반품 1건, 집하함 3번에 넣었습니다.' },
        { who: '집하 기사', t: '02:19', text: '집하함 3번은 후문에 두고 다음 기사에게 인계할 예정입니다. 확인하실 물건이 있으면 점장님 입회하에 열어 주세요.' },
      ],
    }],
  },
  records: {
    handoff: {
      title: '새벽 집하 기록', range: '12월 3일', ev: 'manifest',
      cols: ['시각', '라벨 번호', '집하함', '처리 방식'],
      rows: [['02:17', 'R-621', '3번', '라벨 스캔']],
      foot: '라벨을 읽은 시각과 인계받을 집하함 번호만 기록합니다.',
    },
  },
  cctv: [{
    id: 'shop', short: '매장', name: '별밤24 · 매장 CCTV',
    shot: { set: 'nightshop', cam: [4.7, 3.15, 3.4], look: [-1.4, 0.9, -2.4], fov: 53 },
    frames: [
      {
        t: '02:16:42', day: '2026-12-03', ev: 'customer', sceneState: 'before',
        figs: [{ id: 'woobin', at: [1.5, 2.5], ry: 0.6, over: { extras: [] }, walk: 0.4 }],
        caption: '손님은 계산대에 들르지 않고 빈손으로 출입구를 나간다.',
      },
      {
        t: '02:17:05', day: '2026-12-03', sceneState: 'before',
        figs: [{ id: 'detective', at: [-1.5, -1.5], ry: Math.PI, over: { extras: [] } }],
        caption: '기사는 선반 왼쪽의 봉투에서 R-621 라벨을 스캔한다.',
      },
      {
        t: '02:17:11', day: '2026-12-03', ev: 'footage', sceneState: 'pickup',
        figs: [{ id: 'detective', at: [-2.75, -1.2], ry: 2.3, over: { extras: [] } }],
        caption: '기사가 그 옆의 봉투를 집하함 3번에 넣는다. 집하함 위에 빨간 테이프가 붙은 봉투가 보인다.',
      },
    ],
  }],
  examine: {
    shiftlog: () => ({
      title: '계산대 인수인계표', ev: 'deposit',
      visual: { kind: 'notice', title: '02:08 · 입금 준비', text: '입금 봉투 S-184\n은색 봉투 오른쪽 위에 빨간 테이프 붙임.\n점장 확인 전까지 개봉 금지.', foot: '이정민' },
      body: '인수인계표 아래에 테이프 조각이 붙어 있다.',
    }),
    parcel: () => ({
      title: '택배 선반에 남은 봉투', ev: 'parcel',
      visual: { kind: 'notice', title: '반품 라벨', text: 'R-621\n12월 3일 새벽 집하' },
      body: '라벨이 붙은 은색 봉투가 그대로 남아 있다. 빨간 테이프는 없다.',
    }),
    callowner: state => ({
      title: '계산대 전화',
      body: (state.has('footage') && state.has('deposit')) ? '봉투의 이동을 보여 주는 장면을 찾았다. 점장에게 알리자.' : '점장에게 전화할 수 있다. 인수인계표에서 입금 봉투의 특징을 확인하고, CCTV에서 그 봉투가 어디로 갔는지 찾아보자.',
      action: (state.has('footage') && state.has('deposit')) ? { act: 'verdict', label: '점장에게 전화한다' } : null,
    }),
  },
};
