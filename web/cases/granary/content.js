const grainPaper = (title, text, foot) => ({kind:'inkpaper', title, text, foot});
const grainDoc = (title, ev, text, foot) => ({title, ev, visual:grainPaper(title,text,foot)});
const grainMissing = (st, ids) => ids.filter(id => !st.hasEv(id)).map(id => CASE.evidence[id].title);

window.CONTENT = {
  phone: {threads:[]},
  examine: {
    grainCharge: () => grainDoc('첫 조사 보고 초안','charge',
      '고발 · 배급 전날 밤\n관곡 서른 섬이 한꺼번에 없어졌다.\n근거 · 지난가을 장부 잔량, 짐꾼 도윤의 자백\n실물을 마지막으로 센 날 · 기재 없음',
      '작성자 수령 측 서리 · 송 검관 확인 전'),
    grainSample: st => ({
      title:'됫박과 체', kick:'창고 자루 검사',
      visual:{kind:'graintray', old:false, sifted:st.hasEv('sample')},
      body:st.hasEv('sample')
        ? '앞줄과 뒷줄에서 자루의 위아래를 각각 한 되씩 떴다. 체에 남은 낟알을 눌러 보니 속이 빈 벼 껍질이 대부분이다. 이 검사는 지금 자루의 상태를 보여 준다.'
        : '한 자루의 겉만 보면 안쪽까지 같은지 알 수 없다. 앞줄과 뒷줄에서 한 자루씩 골라, 각각 위아래에서 같은 양을 떠 보자.',
      action:st.hasEv('sample') ? null : {act:'examinestep',v:'sift',label:'네 곳에서 한 되씩 떠서 체에 친다'},
    }),
    grainArchive: st => ({
      title:'지난가을 인계함', kick:'날짜가 적힌 견본',
      visual:{kind:'graintray', old:true, sifted:st.hasEv('old')},
      body:st.hasEv('old')
        ? '지난가을 인계일에 관아와 마을 대표가 함께 봉한 견본이다. 지금 채취한 것과 같은 쭉정이가 나온다. 당시 모든 자루가 이랬는지는 알 수 없지만, 그날 밤까지 장부대로 서른 섬이 온전히 있었다는 것과는 맞지 않는다.'
        : '봉인에는 지난가을 날짜와 관아 및 마을 대표의 표식이 나란히 있다. 별지에는 배급할 관곡으로 분류한 자루에서 견본을 떴다고 적혀 있다.',
      action: st.hasEv('old') ? null : {act:'examinestep',v:'archive',label:'입회 아래 인계 견본을 열고 체에 친다'},
    }),
    grainBrother: () => ({
      title:'순라 대기처 · 도윤', ev:'brother',
      lines:[['도윤','초저녁에 어르신이 처마로 와서 보리 세 자루를 가져가라셨어. 담 안 자루에는 손도 안 댔어.'],['서린','그런데 왜 전부 훔쳤다고 했어?'],['도윤','신필이 자루 받은 집을 대면 다 같이 잡아들이겠다고 했어. 그 집에서 겨우 저녁을 지었는데.'],['도윤','어르신과 헤어진 뒤 일은 몰라. 돌아왔을 때는 순라가 와 있었어.']],
    }),
    grainShop: () => grainDoc('곡물전 매매표','seller','구매인 · 창고 관리인 한 노인\n물품 · 보리 세 자루, 당일 개인 돈으로 받음\n빈 자루는 곡물전으로 돌려줄 것\n표식 · 푸른 실 두 땀, 나무패 솔 · 달 · 돌','배급 전날 · 곡물전 주인 확인'),
    grainBags: st => ({
      title:'곡물전에 돌아온 빈 자루',
      ev:st.hasEv('seller') ? 'sacks' : null,
      visual:grainPaper('빈 자루에 달린 표식','솔 · 달 · 돌\n세 자루 모두 입구에 푸른 실 두 땀.','배급 전날 저녁, 세 집에서 각 한 자루씩 돌아옴'),
      body:st.hasEv('seller')
        ? '나무패와 실이 모두 매매표와 맞는다. 솔과 달 자루를 돌려준 두 집은 각각 도윤에게 받았다고 말했다. 돌 자루를 돌려준 집은 건네준 사람의 얼굴을 못 봤다.'
        : '표식만으로 누가 산 보리인지 알 수 없다. 바로 옆의 매매표에 판매할 때 쓴 표식이 남아 있다.',
    }),
    grainReceipt: () => grainDoc('주민들이 맡긴 영수증','cash','영수증 열일곱 · 김 씨 집 · 삼월 스무날\n지난 곡식 빚, 돈 두 냥으로 받음 · 신필\n\n영수증 열여덟 · 이 씨 집 · 삼월 스무날\n지난 곡식 빚, 돈 세 냥으로 받음 · 신필','대필상에 맡긴 주민 보관본'),
    grainPurse: () => grainDoc('전당포 수취증','purse','삼월 스무날 저녁 · 신필 개인 빚에서 다섯 냥을 제함.\n관아 수납 봉투 안에 있던 쪽지 둘도 따로 보관함.\n열일곱 · 김 씨 집 · 두 냥 / 열여덟 · 이 씨 집 · 세 냥','돈을 싼 봉투가 관아 물건이라 찜찜해 주인이 그대로 두었다.'),
    grainNotebook: () => grainDoc('한 노인의 인계 수첩','first','재작년 가을, 수해 뒤. 서른 섬을 받지 못했다.\n이대로 올리면 먹을 것이 없는 집들을 또 들볶을 것이다.\n받은 것으로 적고, 내 이름을 써 넘겼다.\n\n뒷장 · 올해 김 씨 두 냥, 이 씨 세 냥. 신필이 받고도 관아 돈에는 올리지 않았다. 오늘 밤 직접 물어볼 것.\n\n곁에 놓인 당시 장부 · 관곡 서른 섬 입고 / 확인 한 노인','한 노인 보퉁이 · 수첩의 날짜와 인수 장부 날짜가 같다.'),
    grainLedger: () => grainDoc('관아 올해 정산 장부','ledger','삼월 스무날 · 김 씨 집 / 곡식 납부 / 돈 없음\n삼월 스무날 · 이 씨 집 / 곡식 납부 / 돈 없음\n납부 확인만 적혀 있음. 실물 대조란은 비어 있다.\n정리 · 수납 아전 신필','같은 날의 관아 현금 수입 통계에도 두 집 이름은 없다.'),
    grainExam: () => ({
      title:'첫 검시 소견과 저녁 순라 기록',ev:['exam','time'],
      visual:grainPaper('검시 문서 묶음','검시 · 계단 모서리와 맞는 외상. 추락 경위는 미상.\n\n순라 · 신필은 관아로 돌아와 열쇠를 넣어 두었다. 부상자는 보고하지 않았다. 잠시 뒤 복례가 찾아와 창고에 사람이 쓰러졌다고 알렸다. 함께 문을 열었으나 한 노인은 이미 숨져 있었다.','검시 소견 및 당직자 문답'),
    }),
    grainHear: st => ({
      title:'떡집 뒤 주방 · 옥분',
      visual:{kind:'routeplan',title:'담 너머 소리의 동선',levels:[['창고 안',['계단 아래','열린 뒤쪽 문']],['담 밖',['낮은 담','옥분의 주방']]]},
      lines:st.hasEv('hear')
        ? [['옥분','떡 찌는 불을 끄려는데 노인 목소리가 났어. “신필아, 다리를 못 움직이겠다. 사람을 불러 다오.” 담이 눈앞을 가려서 문을 잠그는 손은 못 봤지.']]
        : [['옥분','나는 여기 불 앞에 있었어. 담 너머로 사람들이 오가는 소리는 들리지만 손이나 얼굴은 안 보여.']],
      action:st.hasEv('hear') ? null : {act:'examinestep',v:'listen',label:'옥분이 있던 자리에서 진술을 듣는다'},
    }),
    grainSee: st => ({
      title:'창고 뒤뜰 · 복례',
      visual:{kind:'routeplan',title:'빗장이 보이는 위치',levels:[['뒤뜰',['복례가 서 있던 곳','문짝의 바깥걸쇠']],['시야 밖',['문짝 뒤 직각 모퉁이','계단 아래']]]},
      lines:st.hasEv('see')
        ? [['복례','신필이 열린 문 쪽을 향해 “기다리시오” 하고는, 바깥걸쇠에 자물쇠를 채웠어요. 그 이가 떠나자마자 제가 순라에 알렸어요. 계단 안에서 누가 어떻게 넘어진 건 못 봤습니다.']]
        : [['복례','저는 문 옆 돌에서 쌀겨를 쓸고 있었어요. 문이 열려도 안쪽 계단은 모퉁이를 돌아야 보여요.']],
      action:st.hasEv('see') ? null : {act:'examinestep',v:'watch',label:'복례가 서 있던 자리에서 진술을 듣는다'},
    }),
    grainJudge: st => {
      const needed = st.flags.testimony ? [] : grainMissing(st, st.flags.accounts
        ? ['hear','see','exam','time']
        : ['charge','sample','old','brother','seller','sacks','first','cash','ledger','purse']);
      const stage = st.flags.testimony ? 'finish' : st.flags.accounts ? 'hear' : 'stock';
      return {
        title:'송 검관',body:needed.length ? '함께 대조할 자료를 더 찾아보자.\n' + needed.join(' · ')
          : ({stock:'자루와 장부를 가져왔군요. 어젯밤 일부터 따로 살펴봅시다.',hear:'이제 관리인의 마지막 행적을 확인합시다.',finish:'곡식과 인명 사건을 다른 문서에 적었소. 함께 확인합시다.'})[stage],
        action:needed.length ? null : {act:'verdict',v:stage,label:({stock:'곡식과 장부를 대조한다',hear:'검시와 증언을 대조한다',finish:'두 보고서를 읽는다'})[stage]},
      };
    },
  },
  examineSteps: {
    sift:{object:'grainSample', evidence:'sample'},
    archive:{object:'grainArchive', evidence:'old'},
    listen:{object:'grainHear', evidence:'hear'},
    watch:{object:'grainSee', evidence:'see'},
  },
};
