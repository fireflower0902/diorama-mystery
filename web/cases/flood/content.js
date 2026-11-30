const floodDate = '2026-12-03';
const record = (title, text, foot) => ({ kind: 'notice', title, text, foot });
const plan = (title, levels) => ({ kind: 'routeplan', title, levels });
const missingRecords = [
  ['report', '최종 사고보고서'], ['radio', '무전 전문'], ['gates', '두 문의 개폐 기록'],
  ['shutter', '계단 방화셔터 명판'], ['barrier', '하역장 차수문 명판'],
  ['frames', '연속 구조 사진'], ['crew', '당시 구조대 인원표'], ['intake', '초기 점검표'],
  ['followup', '최종 확인표'], ['draft', '수빈의 기사 초안'],
];

window.CONTENT = {
  phone: {
    threads: [{
      id: 'subin', name: '수빈', fig: 'floodSubin', unread: 2, ev: 'message',
      msgs: [
        { who: '수빈', t: '20:54', text: '아빠한테 9시 방재실에서 만나자고 했어. 오늘은 보고서 말고 아빠 얘기를 먼저 들을래.' },
        { who: '수빈', t: '20:56', text: '난 새빛세탁 셔터 옆 회색 판부터 볼게. 그 사람이 문을 닫은 건 맞아. 그런데 우리가 계속 다른 문을 보고 있었어.' },
        { who: '나', t: '21:03', text: '나 도착했어. 같이 가자. 어디 있어?' },
      ],
    }],
  },
  cctv: [{
    id: 'flood', name: 'CAM 02 · 중앙 통로', short: '중앙 통로',
    shot: { set: 'floodEntry', cam: [4.4, 3.2, 3.5], look: [2.4, 1, -2.1], fov: 55, exposure: 1.12 },
    frames: [
      { t: '20:58:04', day: floodDate, figs: [{ id: 'floodSubin', at: [2, -1.3], ry: Math.PI, walk: 0.2 }], caption: '수빈이 새빛세탁 쪽으로 걸어간다.' },
      { t: '20:58:15', day: floodDate, figs: [{ id: 'floodSubin', at: [4, -2.75], ry: Math.PI }], caption: '수빈이 새빛세탁 셔터 옆 회색 판 앞에 멈춘다. 이후 이 카메라에 다시 찍히지 않는다.', ev: 'walkin' },
    ],
  }],
  records: {
    gates: {
      title: '2008년 7월 24일 설비 일지', range: '현장 수기 대조본', ev: 'gates',
      cols: ['시각', '설비', '기록'],
      rows: [
        ['21:02', 'F-01 · 계단 방화셔터', '화재 수신반 신호 · 자동 하강'],
        ['21:07', 'C-02 · 하역장 차수문', '현장 손잡이 · 수동 닫힘'],
      ],
      foot: '사후 점검 결과. F-01 하강 신호의 발생 원인은 특정하지 못했다.',
    },
    crew: {
      title: '사고 당일 인원·장비표', range: '2008년 7월 24일', ev: 'crew',
      cols: ['소속', '담당자', '사진에서 식별할 표식'],
      rows: [
        ['구조대', '윤태식', '주황색 구조 헬멧 · 전면 번호 12'],
        ['야간 경비', '임성철', '남색 근무복 · 흰 반사띠 조끼'],
      ],
      foot: '당일 구조팀 배정표와 상가 근무일지의 장비 기재를 대조했다.',
    },
  },
  zooms: {
    floodPhotoOne: {
      set: 'floodAlley', cam: [1.7, 2.25, 0.75], look: [2.9, 1.15, -3.0], fov: 48, hideNpcs: true, sceneState: 'archive',
      figs: [{ id: 'floodGuard', at: [2.39, -3.12], ry: 0.28, arms: [-1.02, -0.84] }, { id: 'floodChild', at: [2.49, -2.64], y: 0.58, ry: 0.15 }],
      caption: '2008.07.24 21:15:12 · 첫 컷. 북2 기둥과 L-03 명판. 흰 반사띠 조끼를 입은 사람이 안쪽에서 담요를 두른 아이를 올린다.',
    },
    floodPhotoTwo: {
      set: 'floodAlley', cam: [1.7, 2.25, 0.75], look: [2.9, 1.15, -3.0], fov: 48, hideNpcs: true, sceneState: 'archive',
      figs: [{ id: 'floodFather', over: { extras: ['floodHelmet'] }, at: [2.21, -2.18], ry: 0.06, arms: [-1.05, -0.9] }, { id: 'floodChild', at: [2.81, -1.91], y: 0.50, ry: 0.25 }],
      caption: '2008.07.24 21:15:16 · 다음 컷. 같은 북2 기둥. 헬멧 12번 대원이 바깥에서 아이를 받는다.',
    },
  },
  examine: {
    floodNotice: () => ({
      title: '철거 전 통행 안내', ev: 'plan_now',
      visual: plan('현재 안내도 · 일반 통행로만 표시', [
        ['B1', ['입구 계단', '중앙 통로', '새빛세탁 옆 벽']],
        ['B1', ['중앙 통로', '방재실']],
        ['지상', ['입구 계단', '북측 하역 골목']],
      ]),
      body: '세탁소 쪽 회색 판은 안내도에서 벽으로 그려져 있다. 하단에 “작업용 출입구 제외”라고 적혀 있다.',
    }),
    floodShutter: () => ({
      title: '계단 방화셔터', ev: 'shutter',
      visual: record('F-01 · 계단 방화셔터', '중앙 통로와 동쪽 계단을 구획하는 설비.\n화재 수신반 연동.', '새온 지하상가 · 설비 명판'),
      body: '사고 당시 수위는 무릎 높이까지 표시돼 있다. 현재 계단 쪽 통행이 막혀 있어 중앙 통로로 돌아가야 한다.',
    }),
    floodHatch: st => st.flags.rescued ? {
      title: '새빛세탁 옆 점검문',
      body: '수빈은 반출구로 나갔다. 구조대가 추락 지점에 안전 표식을 남겼다.',
    } : ({
      title: '새빛세탁 옆 점검문', ev: 'hatch',
      lines: [
        ['해진', '회색 판 아래에 경첩이 있다. 문 안쪽에는 B1 세탁 작업실이라고 적혀 있다. 수빈아, 거기 있어?'],
        ['수빈', '응. 점검문 뒤 바닥 덮개가 깨져서 떨어졌어. 손전등은 켜지는데 발목 때문에 사다리까지 못 가겠어.'],
      ],
      action: st.flags.reported ? null : { act: 'verdict', v: 'report', label: '여기서 구조를 요청한다' },
    }),
    floodReport: () => ({
      title: '최종 사고보고서 사본', ev: 'report',
      visual: record('사고조사 보고서 · 8월 6일 발행', '조사 대상: 2008년 7월 24일 새온 지하상가 침수\n계단 쪽 F-01이 닫힌 뒤 세 명이 셔터 안쪽에 고립됨.\n폐쇄 경위: 21:07 경비원 “닫았습니다” 보고를 근거로 경비원이 계단 쪽 문을 닫은 것으로 판단.', '발췌 · 사고 경위 4쪽'),
      body: '보고서에는 “닫았습니다” 바로 앞의 말이 실려 있지 않다.',
    }),
    floodTape: () => ({
      title: '수빈이 확보한 무전 전문', ev: 'radio',
      visual: record('녹취 원본 전사 · 21:07', '21:07:04 상황실  “하역장 차수문 C-02, 닫혔습니까?”\n21:07:09 임성철  “닫았습니다. 하역장 쪽 물은 줄었습니다.”\n21:07:15 상황실  “확인했습니다. 계단 쪽 상황은 별도로 보고 바랍니다.”', '공개된 녹취 전사 · 수빈 파일'),
      body: '회신은 하역장 차수문에 관한 것이었다. 계단 쪽 설비는 뒤이어 따로 언급된다.',
    }),
    floodIntake: () => ({
      title: '초기 점검표', ev: 'intake',
      visual: record('7월 24일 20:41 · 현장 점검', '북측 하역 골목 L-03\n외부 적재물 다수. 안쪽 미확인.\n분류: 통행 불가.\n판단자: 구조대 윤태식', '구조 활동 일지 · 초기 첨부'),
      body: '초기 보고다. 이때 실제로 사람이 통과했는지까지는 알 수 없다.',
    }),
    floodFollowup: () => ({
      title: '최종 확인표와 정정 기록', ev: 'followup',
      visual: record('8월 2일 · 재확인 서명', 'L-03: 통행 불가 (초기 분류 유지)\n미성년 구조 위치: 동쪽 계단\n대피 동선 확인: 윤태식 서명\n정정 요청: 없음', '최종 보고서 부속 확인표'),
      body: '구조가 끝난 뒤에 작성한 확인표다. 마지막 구조 사진을 찍은 날짜보다 뒤다.',
    }),
    floodAlbum: () => ({
      title: '수빈의 취재 사진 봉투', ev: 'frames',
      visual: { kind: 'contactsheet', photos: [
        { key: 'floodPhotoOne', label: '21:15:12 · 반출구 안쪽' },
        { key: 'floodPhotoTwo', label: '21:15:16 · 반출구 바깥' },
      ] },
      body: '두 장 모두 새빛세탁의 간판 아래에서 찍혔다. 오른쪽 기둥의 북2 표시와 L-03 명판이 같은 자리에 있다. 두 번째 사진에는 12번 헬멧이 선명하다.',
    }),
    floodDraft: () => ({
      title: '수빈의 기사 초안', ev: 'draft',
      visual: record('취재 메모 · 오늘 21:00', '확인: 사진 속 윤태식은 아이를 받아 올렸다.\n확인: 최초 점검과 최종 확인 모두 윤태식 서명.\n미확인: 처음에 왜 통행 불가로 판단했나?\n미확인: 구조 뒤 왜 정정하지 않았나?\n현장에서 아버지에게 직접 듣기. 이유를 짐작해 넣지 말 것.', '윤수빈 · 발행 전 초안'),
      body: '초안에서 아버지의 답변 자리는 비어 있다. 회신을 기다리는 취재 메모다.',
    }),
    floodSection: () => ({
      title: '세탁소 증축 단면도', ev: 'section',
      visual: plan('2006년 작업 동선 · 작업실에서 지상까지', [
        ['지하', ['B1 세탁 작업실', '작업용 계단', 'L-03 반출구']],
        ['지상', ['L-03 반출구', '북2 기둥', '북측 하역 골목']],
        ['별도', ['차량 경사로', 'C-02 차수문']],
      ]),
      body: '작업실은 반출구 L-03을 통해 북측 하역 골목으로 이어진다. 지하의 점검문과는 접근 방향이 다르다.',
    }),
    floodFather: st => {
      const missing = missingRecords.filter(([id]) => !st.has(id)).map(([, title]) => title);
      const ready = st.flags.rescued && !missing.length && !st.flags.witness;
      return {
        title: '아버지 윤태식',
        body: st.flags.witness ? '아버지는 녹음기 앞에 앉아 있다. “준비됐으면 켜라.”'
          : !st.flags.rescued ? '“수빈이부터 찾아야지. 이 자료들은 수빈이가 가져온 거다. 구조대가 들어갈 길이 있을지 봐 줄래?”'
          : ready ? '“사진에 뭐가 나왔니? 어떤 기록이 틀렸는지 하나씩 같이 보자.”'
          : '아버지는 당시 기록을 펼쳐 놓고 있다. 더 확인할 자료가 있다.\n\n' + missing.join(' · '),
        action: ready ? { act: 'verdict', v: 'fatherDoor', label: '확인한 기록을 놓고 묻는다' } : null,
      };
    },
    floodRecorder: st => ({
      title: '수빈의 녹음기',
      body: st.flags.witness ? '아버지에게 직접 들은 답과 당시 기록이 맞춰졌다. 녹음기는 인터뷰가 시작되기를 기다리고 있다.' : '마지막 파일은 오늘의 인터뷰를 위해 비워 둔 상태다.',
      action: st.flags.witness ? { act: 'verdict', v: 'finish', label: '아버지의 진술을 녹음한다' } : null,
    }),
    floodMark: () => ({
      title: '북측 골목 철거 표지', ev: 'alley_map',
      visual: record('철거 전 출입구 확인', 'L-03 · 옛 세탁소 반출구 · 북2 기둥 옆\n03 · 세탁물 집하함 번호 (건물 출입구 아님)\nC-02 · 차량 경사로 차수 설비', '해체 현장 · 북측 하역 골목'),
      body: 'L-03은 옛 세탁소 간판 아래에 남아 있다. 번호 03만 보고 고르면 집하함과 헷갈릴 수 있다.',
    }),
    floodBarrier: () => ({
      title: '하역장 차수문', ev: 'barrier',
      visual: record('C-02 · 하역장 차수문', '차량 경사로에서 유입되는 물을 막는 설비.\n세탁 작업실 출입구와 별개.', '새온 지하상가 · 설비 명판'),
      body: '경사진 차량 진입로의 낮은 물막이 문이다. 사람이 드나드는 작업실 반출구와 모양이 다르다.',
    }),
    floodBin: () => ({
      title: '03번 세탁물 집하함',
      body: '뚜껑 아래에 바퀴가 달렸다. 번호는 세탁물 수거용이다. 이 안쪽에 통로가 연결되어 있지는 않다.',
    }),
    floodFloodExit: st => ({
      title: '북2 기둥 옆 · L-03',
      ev: st.flags.reported && st.has('section') ? 'response' : null,
      body: st.flags.rescued ? '구조대가 진입한 반출구다. 입구에 안전 테이프가 둘러져 있다.'
        : !st.flags.reported ? '낮은 금속문 옆에 L-03 명판이 있다. 수빈이 어디 있는지부터 확인하고 구조를 요청하자.'
        : !st.has('section') ? '명판에 L-03이라고 쓰여 있다. 작업실로 이어지는 문인지 방재실의 옛 단면도로 확인할 수 있다.'
        : '“수빈아!” 금속문 안에서 “언니, 여기야!” 하는 대답이 들린다. 골목 앞에서 기다리는 구조대에 정확한 위치를 전하자.',
      action: !st.flags.rescued && st.flags.reported && st.has('section') ? { act: 'verdict', v: 'rescue', label: '구조대에 이 반출구를 알려 준다' } : null,
    }),
  },
};
