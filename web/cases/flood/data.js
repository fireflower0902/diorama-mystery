window.CASE = {
  id: 'below-waterline',
  title: '침수선 아래',
  tagline: '철거 전날 밤, 동생이 옛 지하상가에서 사라졌다.',
  startRoom: 'floodEntry',
  roomNames: {
    floodEntry: '새온 지하상가 · 중앙 통로',
    floodOffice: '새온 지하상가 · 방재실',
    floodAlley: '지상 · 북측 하역 골목',
  },
  dateLabel: '12월 3일 (목)',
  startClock: { h: 21, m: 8 },
  player: 'floodHaejin',
  theme: { wood: 0x424c49, woodDark: 0x2d3637 },
  howto: '동생의 마지막 메시지부터 확인한다. 현장을 살피고, 기록에 적힌 것과 직접 확인한 것을 구분하자.',
  intro: [
    { kicker: '2008년 7월 24일 · 새온 지하상가', text: '밤새 내린 비에 지하상가가 잠겼다. 계단 앞에서 세 사람이 숨졌다. 일곱 살의 나는 살아 돌아왔다. 아빠는 계단에서 나를 안고 나왔다고 했다.' },
    { kicker: '18년 뒤 · 철거 전날', text: '사고를 취재하던 동생 수빈이 오늘 아빠와 이곳을 함께 걸어 보고 싶다고 했다. 내가 도착했을 때 아빠만 방재실에 와 있었다.' },
    { kicker: '수빈의 마지막 메시지', text: '“언니, 그 사람이 문을 닫은 건 맞아. 그런데 우리가 계속 다른 문을 보고 있었어.” 9시가 지나자 문자를 보내도 답이 없었다.' },
  ],
  evidence: {
    message: { title: '수빈의 마지막 문자', src: '내 휴대폰 · 수빈', note: '20:56. 세탁소 셔터 옆을 먼저 살펴보고 21:00에 방재실에서 만나기로 했다.' },
    plan_now: { title: '철거 전 통행 안내도', src: '상가 · 입구 게시판', note: '중앙 통로 끝은 벽으로 표시됐다. 이 지도에는 일반 통행로만 표시한다고 적혀 있다.' },
    walkin: { title: '20:58 중앙 통로 영상', src: 'CCTV · 중앙 통로', note: '수빈은 방재실을 지나 새빛세탁 옆의 회색 판 앞으로 간다.' },
    hatch: { title: '회색 판의 경첩', src: '상가 · 새빛세탁', note: '회색 판은 점검문이었다. 문 안의 표지는 B1 세탁 작업실. 아래에서 발목을 다친 수빈의 응답이 들렸다.' },
    report: { title: '2008년 최종 사고보고서', src: '방재실 · 사고 자료', note: '21:07 경비원 임성철의 “닫았습니다”라는 보고를 인용해 계단 쪽 F-01 셔터 폐쇄의 근거로 삼았다. 세 명이 계단 반대편에서 발견됐다.' },
    radio: { title: '21:07 무전 전문', src: '방재실 · 녹취 원본', note: '상황실이 하역장 차수문 C-02를 물었고, 임성철이 “닫았습니다”라고 답했다. F-01에 대한 보고는 없었다.' },
    gates: { title: '두 문의 개폐 기록', src: '방재실 · 설비 일지', note: '21:02 F-01 화재 수신반 신호로 자동 하강. 21:07 C-02 현장 수동 닫힘. 후속 점검은 수신반 신호의 발생 원인을 확정하지 못했다.' },
    shutter: { title: '계단 방화셔터 F-01', src: '상가 · 계단 입구', note: '명판에 F-01 · 계단 방화셔터라고 적혀 있다. 하역장 차수문과는 별도 설비다.' },
    barrier: { title: '하역장 차수문 C-02', src: '하역 골목 · 램프', note: '명판에 C-02 · 하역장 차수문이라고 적혀 있다. 골목 경사로에서 상가로 흐르는 물을 차단하는 위치다.' },
    intake: { title: '사고 당일 초기 점검표', src: '방재실 · 점검 서류', note: '20:41, 구조대원 윤태식. L-03 반출구 입구에 적재물 다수. 내부 미확인. 통행 불가로 분류.' },
    crew: { title: '당시 구조대 인원표', src: '방재실 · 점검 서류', note: '구조대원 헬멧 표식 12는 윤태식. 경비원 임성철은 근무복에 흰 반사띠가 달린 조끼를 입었다.' },
    frames: { title: '이어 찍은 구조 사진', src: '방재실 · 취재 사진', note: '21:15:12, 반사띠 조끼를 입은 임성철이 안쪽에서 아이를 올린다. 다음 컷에서 헬멧 12번 윤태식이 아이를 받는다. 외벽에 L-03과 북2 기둥이 함께 보인다.' },
    followup: { title: '최종 확인표와 정정 기록', src: '방재실 · 정정철', note: '8월 2일 윤태식이 대피 동선 항목을 확인했다. 초기 점검의 L-03 통행 불가가 그대로 남았고, 아이의 구조 위치는 동쪽 계단으로 기재됐다.' },
    draft: { title: '수빈의 기사 초안', src: '방재실 · 수빈의 노트북', note: '점검 시점에 왜 통행 불가로 봤는지, 구조 뒤 왜 정정하지 않았는지는 미확인. 윤태식에게 21:00 현장 인터뷰를 요청했다.' },
    section: { title: '세탁소 작업실 단면도', src: '방재실 · 증축 도면', note: 'B1 세탁 작업실에서 지상으로 이어지는 작업용 계단은 북2 기둥 옆 반출구 L-03에서 끝난다. C-02는 별도의 차량 경사로에 있다.' },
    alley_map: { title: '북측 골목 철거 표지', src: '하역 골목 · 안내판', note: '옛 L-03은 세탁소 간판 아래 북2 기둥 옆에 남아 있다. 세탁물 집하함 번호 03은 시설 번호와 별개다.' },
    response: { title: '북2 기둥 옆의 응답', src: '하역 골목 · L-03', note: '반출구에 대고 부르자 같은 작업실에 갇힌 수빈이 대답했다. 골목 출입문 앞의 구조대에 정확한 위치를 넘길 수 있다.' },
  },
  timeline: {
    intake: [['07/24 20:41', '사고 당일 · L-03 통행 불가로 보고']],
    gates: [['07/24 21:02', '사고 당일 · F-01 자동 하강']],
    radio: [['07/24 21:07', '사고 당일 · C-02 닫힘 보고']],
    frames: [['07/24 21:15', '사고 당일 · L-03에서 아이 구조']],
    followup: [['08/02 10:00', '사고 이후 · 대피 동선 최종 확인']],
    message: [['12/03 20:56', '현재 · 수빈의 마지막 메시지']],
    walkin: [['12/03 20:58', '현재 · 수빈이 관리 통로로 이동']],
  },
  evidenceGroups: [['내 휴대폰', '▯'], ['상가', '▣'], ['방재실', '▤'], ['하역 골목', '⌖'], ['CCTV', '◉']],
  people: [
    { id: 'subin', name: '윤수빈', role: '동생 · 기자', fig: 'floodSubin', claims: [['draft', '아버지의 초기 판단과 최종 기록에 관해 직접 묻고 싶어 했다.']] },
    { id: 'father', name: '윤태식', role: '아버지 · 당시 구조대원', fig: 'floodFather', claims: [['intake', '초기 점검에서 L-03을 통행 불가로 분류했다.'], ['frames', '헬멧 12번을 쓴 채 L-03 밖에서 아이를 받아 올렸다.']] },
    { id: 'guard', name: '임성철', role: '당시 야간 경비원', fig: 'floodGuard', claims: [['radio', '무전으로 C-02가 닫혔다고 보고했다.'], ['frames', '작업실 안에서 아이를 반출구 밖으로 올렸다.']] },
  ],
  panels: T => ({
    phone: { title: '내 휴대폰', items: [['phone.msg', '메시지']] },
    cctv: { title: '상가 CCTV', items: T.cctv.map(c => ['cctv.' + c.id, c.short]) },
    records: { title: '방재실 자료', items: [['rec.gates', '개폐 기록'], ['rec.crew', '구조 인원표']] },
  }),
  mission(has, S) {
    if (!S.flags.reported) return '수빈의 행방을 확인한다';
    if (!S.flags.rescued) return '구조대가 접근할 출입구를 찾는다';
    if (!S.flags.witness) return '아버지의 진술을 확인한다';
    return '수빈에게 확인한 사실을 전달한다';
  },
  stage(has, S) {
    if (!has('message') && !has('hatch')) return 'start';
    if (!S.flags.reported) return 'report';
    if (!has('section')) return 'section';
    if (!has('response') || !S.flags.rescued) return 'exit';
    if (!has('radio') || !has('gates') || !has('shutter') || !has('barrier') || !has('report')) return 'doors';
    if (!has('frames') || !has('crew') || !has('intake') || !has('followup') || !has('draft')) return 'record';
    return S.flags.witness ? 'finish' : 'father';
  },
  thoughts: {
    start: [{ t: '수빈은 만나기 직전에 문자를 보냈어. 어디부터 보겠다고 했지?', target: 'phone' }],
    report: [{ t: '새빛세탁 옆 판은 벽처럼 보이지만 아래쪽에 경첩이 있어. 수빈이 대답하면 바로 구조 요청을 하자.', target: 'floodHatch', room: 'floodEntry' }],
    section: [{ t: '현재 안내도는 사람들이 다니던 길만 보여 줘. 방재실에 작업실 단면도가 남아 있을지도 몰라.', target: 'floodSection', room: 'floodOffice' }],
    exit: [{ t: '작업실 단면도에 나온 출구는 북측 골목으로 이어져. 현장에서 표식을 찾고 이름을 불러 보자.', target: 'floodMark', room: 'floodAlley' }],
    doors: [{ t: '어떤 문을 닫은 건지 알려면 원본 무전과 개폐 기록을 함께 봐야 해. 문에 붙은 명판도 확인하자.', target: 'floodTape', room: 'floodOffice' }],
    record: [{ t: '사진 속 사람이 누군지 알려면 헬멧 표식과 인원표를 대조해야 해. 초기 보고와 최종 확인표도 날짜순으로 읽자.', target: 'floodAlbum', room: 'floodOffice' }],
    father: [{ t: '아빠가 언제 무엇을 알았는지는 기록으로 확인했어. 그 뒤에 왜 정정하지 않았는지 직접 물어보자.', target: 'floodFather', room: 'floodOffice' }],
    finish: [{ t: '아빠가 직접 말했어. 방재실 녹음기에 진술을 남겨 수빈에게 돌려주자.', target: 'floodRecorder', room: 'floodOffice' }],
  },
  verdict: {
    title: '침수선 아래',
    start: 'report',
    allowExit: true,
    endLabel: '녹음을 저장한다',
    names: { me: '해진', subin: '수빈', father: '아버지', rescue: '구조대' },
    figs: { subin: 'floodSubin', father: 'floodFather', rescue: 'detective' },
    truths: [['route', '옛 반출구에서 수빈을 구조했다'], ['doors', '두 문의 폐쇄 기록을 구분했다'], ['witness', '아버지의 구조와 정정하지 않은 보고를 함께 기록했다']],
    nodes: {
      report: {
        heading: '구조 요청',
        lines: [
          ['me', '새온 지하상가 새빛세탁 옆 점검문 아래에 사람이 있어요. 발목을 다쳤고 의식은 있습니다.'],
          ['rescue', '출동하겠습니다. 안으로 내려가지 마세요. 지상에서 같은 작업실로 접근할 길이 확인되면 알려 주세요.'],
          ['subin', '언니, 나 여기 있어. 아빠 인터뷰 전에 출구 위치만 확인하려다가… 언니 목소리가 들려서 다행이다.'],
        ],
        flag: 'reported', close: '수빈에게 기다리라고 말한다',
      },
      rescue: {
        heading: '구조대에 진입 위치 전달',
        lines: [
          ['me', '북측 하역 골목, 북2 기둥 옆 L-03 반출구입니다. 여기서 부르니 수빈이 대답했어요.'],
          ['rescue', '이 반출구가 추락한 작업실과 연결된다는 걸 도면에서 확인할 수 있습니까?'],
        ],
        ask: 'evidence', prompt: '작업실과 지상 반출구가 이어지는 근거를 건넨다.',
        accept: ['section'], ok: 'safe',
        retry: '골목 표지는 바깥 위치만 알려 줍니다. 작업실에서 반출구까지 이어지는 경로를 그린 자료가 필요합니다.',
      },
      safe: {
        heading: '북측 하역 골목',
        lines: [
          ['rescue', '단면도 확인했습니다. 여기서 들어가겠습니다. 밖에서 잠시 기다려 주세요.'],
          ['narrator', '오래된 세탁소 간판 아래로 흰 조명이 지나갔다. 잠시 뒤 수빈이 들것에 실려 나왔다.'],
          ['subin', '발목은 병원에서 보자네. 언니, 내 가방에 사진 있어. 아빠한테 첫 장이랑 다음 장을 같이 보여 줘. 나도 아직 아빠 대답은 못 들었어.'],
        ],
        flag: 'rescued', vres: { route: true }, close: '수빈이 구급차에 오르는 것을 본다',
      },
      fatherDoor: {
        heading: '방재실 · 두 개의 문',
        lines: [
          ['father', '수빈은 병원에서 연락 준대. 그래. 오늘은 더 미루지 않으마.'],
          ['me', '보고서에선 임성철 씨가 계단 쪽 문을 닫았다고 했어. 원본부터 다시 확인하고 싶어.'],
          ['father', '보고서에는 “닫았습니다” 한 줄밖에 없지. 그 앞에서 상황실이 물은 건 어느 문이었니?'],
        ],
        ask: 'evidence', prompt: '무전에서 어떤 문을 물었는지 보여 준다.',
        accept: ['radio'], ok: 'fatherTime',
        retry: '요약의 “닫았다”만으로는 문을 특정할 수 없어. 질문과 답이 이어지는 녹취를 보자.',
      },
      fatherTime: {
        heading: '방재실 · 개폐 시각 대조',
        lines: [
          ['me', '하역장 차수문 C-02. 직접 보니까 골목에서 물이 들어오는 길을 막는 문이었어.'],
          ['father', '그럼 계단의 F-01은 그때 어떻게 내려온 거지?'],
        ],
        ask: 'evidence', prompt: 'F-01과 C-02의 작동 시각과 방식이 남은 기록을 보여 준다.',
        accept: ['gates'], ok: 'fatherPhoto', mark: 'doors',
        retry: '문 번호는 확인했어. 언제 어떤 방식으로 닫혔는지 두 줄이 나란히 남은 기록이 필요해.',
      },
      fatherPhoto: {
        heading: '방재실 · 구조 사진',
        lines: [
          ['me', 'F-01이 먼저 자동으로 내려왔어. 5분 뒤 임성철 씨가 닫은 건 C-02야. 보고서에는 서로 다른 사건이 한 일처럼 붙어 있어.'],
          ['father', '맞다. 방화셔터가 왜 자동으로 내려왔는지는 끝내 밝혀지지 않았어. 그날 네가 나온 길 얘기를 해 보자. 내가 널 어디서 받아 들었지?'],
        ],
        ask: 'evidence', prompt: '아버지가 아이를 받아 든 실제 장소와 동작을 보여 준다.',
        accept: ['frames'], ok: 'fatherReport',
        retry: '기존 구조 위치를 되풀이하는 기록 말고, 구조가 진행되던 순간을 볼 수 있는 자료가 필요해.',
      },
      fatherReport: {
        heading: '방재실 · 20시 41분',
        lines: [
          ['me', '북2 기둥 옆 L-03. 조끼 입은 임성철 씨가 안에서 올렸고, 헬멧 12번인 아빠가 밖에서 받았어.'],
          ['father', '그 사람이 널 건네고 다시 들어갔어. 네 손이 얼마나 차가웠는지, 그건 지금도 기억난다.'],
          ['me', '그런데 아빠는 구조하기 전에 그 길을 이미 한번 확인했지.'],
        ],
        ask: 'evidence', prompt: '구조 전에 아버지가 현장을 어떻게 판단했는지 보여 준다.',
        accept: ['intake'], ok: 'fatherFinal',
        retry: '구조 전의 판단을 확인하려면 당시 작성자의 이름과 보고 시각이 적힌 점검표가 있어야 해.',
      },
      fatherFinal: {
        heading: '방재실 · 정정할 기회',
        lines: [
          ['father', '바깥에 물건이 쌓여 있어서 막혔다고 봤다. 안쪽은 확인하지 못했어. 구조할 때는 적재물이 옆으로 밀려 있었고 임성철 씨가 그 길을 썼지.'],
          ['me', '그때 처음 보고가 그대로일 수 없다는 걸 알았잖아. 사고 뒤에 최종 동선도 직접 확인했고.'],
        ],
        ask: 'evidence', prompt: '사고가 끝난 뒤에도 기존 보고가 그대로 남았다는 근거를 보여 준다.',
        accept: ['followup'], ok: 'fatherTruth',
        retry: '초기 보고만으로는 사고 이후의 일을 알 수 없어. 최종 확인 날짜와 확인자도 살펴보자.',
      },
      fatherTruth: {
        heading: '방재실 · 아버지의 답',
        lines: [
          ['father', '서명한 거, 맞다. 그때 바로잡았으면 내가 안쪽을 보지도 않고 통행 불가라고 한 게 드러났을 거야. 그게 두려웠어.'],
          ['me', '수빈은 초안에 그 이유를 적지 않았어. 아빠에게 직접 물어보려고 비워 둔 거였어.'],
          ['father', '내가 네 아버지라서 네가 나 대신 말할 필요는 없어. 녹음기 켜면 내가 직접 말하마.'],
        ],
        flag: 'witness', vres: { witness: true }, close: '녹음기를 확인한다',
      },
      finish: {
        heading: '녹음 중',
        lines: [
          ['narrator', '녹음기에 빨간 불이 들어왔다. 아버지가 점검표를 자기 쪽으로 당겼다.'],
          ['father', '그날 아이를 받아 든 건 접니다. 그 길을 통행 불가라고 기록한 사람도 접니다.'],
          ['father', '안에서 아이를 올려 준 사람은 임성철 씨였습니다. 최종 기록을 확인할 때, 그 사실을 바로잡지 않았습니다.'],
          ['father', '세 가지 모두 적어 주세요.'],
        ],
        end: 'true',
      },
    },
  },
  endings: {
    true: { kind: '기록 정정 요청', title: '침수선 아래', slides: [
      '수빈은 병원에서 녹음을 들었다. 답장은 짧았다. “아빠 목소리로 들으니까, 이제 어느 문장에 누구 이름을 써야 할지 알겠어.”',
      '기사는 두 문을 지도 위에 따로 표시했다. 왜 F-01이 자동으로 내려왔는지는 밝혀지지 않았다고 적었다. 경비원의 무전은 질문까지 함께 실렸다.',
      '철거를 앞둔 날, 유가족은 정정 요청서에 구조 사진과 아버지의 진술을 함께 붙였다. 흐릿한 사진 속에서 나를 향해 서로 다른 쪽의 두 손이 뻗어 있었다.',
    ] },
  },
};
