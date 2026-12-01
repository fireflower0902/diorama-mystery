/* 사건 목록. 각 사건은 cases/<id>/data.js(규칙) + content.js(콘텐츠)로 이루어진다. */
window.CASE_LIST = [
  { id: 'four', save: 'four-degrees', thumb: 'img/case-four.jpg', title: '4°C', tag: '연락이 끊긴 대학원생 동생. 휴대폰은 한강으로, 동생은…?', minutes: '40~60분', level: '보통', where: '대학 연구동 3개 층' },
  { id: 'room', save: 'mochi', thumb: 'img/case-room.jpg', title: '모찌는 어디에', tag: '출장에서 돌아오니, 고양이가 사라졌다.', minutes: '10~15분', level: '쉬움', where: '자취방과 복도' },
  { id: 'night', save: 'night-shift', thumb: 'img/case-night.jpg', title: '새벽 2시 17분', tag: '야간 편의점에서 사라진 입금 봉투. 방금 나간 손님은 빈손이었다.', minutes: '10~15분', level: '쉬움', where: '별밤24 편의점' },
  { id: 'flood', save: 'below-waterline', thumb: 'img/case-flood.jpg', title: '침수선 아래', tag: '철거 전날 사라진 동생. 18년 전 침수 사고의 기록이 구조의 실마리가 된다.', minutes: '30~45분', level: '어려움', where: '옛 지하상가와 하역 골목' },
  { id: 'granary', save: 'empty-granary', thumb: 'img/case-granary.jpg', title: '빈 창고의 밤', tag: '조선의 곡식 창고에서 사람이 죽었다. 도둑을 자처한 동생의 말은 장부와 맞지 않는다.', minutes: '25~40분', level: '보통', where: '조선 · 온재현 관아와 장터' },
];
window.CASE_ID = (() => {
  const q = new URLSearchParams(location.search).get('case');
  const id = q || localStorage.getItem('case-current') || 'four';
  return window.CASE_LIST.some(c => c.id === id) ? id : 'four';
})();
localStorage.setItem('case-current', window.CASE_ID);
