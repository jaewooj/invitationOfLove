export const templates = [
  { id: 'ink', name: '잉크 드로잉', english: 'Ink Drawing', subtitle: '우리다운, 자연스러운 시작', description: '테이프로 붙인 사진과 손으로 그린 잎사귀. 편안하고 다정한 초대장을 만들어보세요.', color: '#6d7b58', title: "WE’RE GETTING\nMARRIED!" },
  { id: 'blush', name: '블러시 스케치', english: 'Blush Sketch', subtitle: '분홍빛으로 물든 약속', description: '은은한 블러시 컬러와 아치형 사진, 섬세한 꽃 장식으로 담아내는 로맨틱한 순간.', color: '#b3727e', title: 'Save the Date' },
  { id: 'sky', name: '스카이 블루', english: 'Sky Blue', subtitle: '맑은 하늘 아래, 우리', description: '동그란 프레임과 하늘을 나는 열기구. 설렘을 가득 담은 경쾌한 초대장입니다.', color: '#628ea9', title: 'HAPPILY\nEVER AFTER' },
];
export const getTemplate = id => templates.find(template => template.id === id) || templates[0];
