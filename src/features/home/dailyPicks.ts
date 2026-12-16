import type { HomeContent } from "./types/homeTypes";

interface Feature {
  poster: string;
  backdrop: string;
  intro: string;
}

// Match TMDB poster filenames rather than database IDs, which vary by environment.
const features: Feature[] = [
  {
    poster: "jjHccoFjbqlfr4VGLVLT7yek0Xn",
    backdrop: "hiKmpZMGZsrkA3cdce8a7Dpos1j",
    intro:
      "반지하에 사는 기우가 언덕 위 저택의 과외 선생이 되면서 두 가족의 일상이 뒤엉킨다.",
  },
  {
    poster: "u1L4qxIu5sC2P082uMHYt7Ifvnj",
    backdrop: "mSDsSDwaP3E7dEfUPWy4J0djt4O",
    intro:
      "터널 너머 신들의 마을에 도착한 치히로. 부모님을 구하려면 낯선 온천장에서 자신의 이름을 지켜야 한다.",
  },
  {
    poster: "atSxEGstxXRoSKDQFBgqQ5lpGSt",
    backdrop: "8ZTVqvKDQ8emSGUEMjsS4yHAwrp",
    intro:
      "꿈속에서 비밀을 훔치던 코브에게 한 사람의 마음에 새로운 생각을 심어 달라는 의뢰가 들어온다.",
  },
  {
    poster: "yACIAqAkSLkX4coHafpyLWAtQjw",
    backdrop: "2meX1nMdScFOoV4370rqHWKmXhY",
    intro:
      "빚에 쫓기던 기훈이 의문의 초대장을 받는다. 그를 기다리는 건 목숨을 걸고 벌이는 어린 시절의 놀이다.",
  },
  {
    poster: "ib6v6qUXzez1x2qIOLN7C0yJNPQ",
    backdrop: "lgotja3xMoJZbynwHfcQcJAEMWH",
    intro:
      "주디와 닉이 수상한 뱀의 행방을 쫓아 주토피아의 낯선 구역으로 향한다.",
  },
  {
    poster: "skZsbkeVQzZ2Pu2xtgulvP15Y7G",
    backdrop: "ob7m6JqZ7jSOocR3VL73VxRC6Is",
    intro:
      "살인 용의자의 경호원으로 위장한 형사. 진실에 가까워질수록 두 사람의 관계는 복잡해진다.",
  },
  {
    poster: "d9yefq8dNke4UbuqStBtUcO9TxD",
    backdrop: "jZAtLKNZbQZZLm9OLcY9rdZZV5F",
    intro:
      "좀비 바이러스가 번진 학교에 갇힌 친구들. 매일 걷던 복도를 건너는 일부터 목숨을 걸어야 한다.",
  },
  {
    poster: "ad9ndytwOckyShSc0A6tx1rZRkW",
    backdrop: "nlPCdZlHtRNcF6C9hzUH4ebmV1w",
    intro:
      "배우를 꿈꾸는 미아와 재즈 피아니스트 세바스찬. 로스앤젤레스의 계절이 바뀌는 동안 두 사람의 꿈도 조금씩 다른 곳을 향한다.",
  },
  {
    poster: "gDN2NWtHbs8ZWEBQM8Dh5OVXdb4",
    backdrop: "8sNiAPPYU14PUepFNeSNGUTiHW",
    intro:
      "다시 돌아오겠다는 약속을 딸에게 남기고, 쿠퍼는 인류가 살아갈 새 터전을 찾아 토성 너머로 떠난다.",
  },
  {
    poster: "2DJCufz3Oa703PbLjNX1pM6MCG2",
    backdrop: "mMtUybQ6hL24FXo0F3Z4j2KG7kZ",
    intro:
      "낯선 방에서 서로의 모습으로 눈을 뜨는 두 사람. 어제의 기억을 이어 주는 건 휴대폰에 남겨 둔 짧은 메모뿐이다.",
  },
  {
    poster: "vsibrPwiJlZHhlrX5f4xFptX3q4",
    backdrop: "xHDynIimfsgj0ZOs0j5ma8v1vmM",
    intro:
      "명화 한 점을 물려받은 호텔 지배인과 신입 로비 보이가 유산을 둘러싼 소동에 휘말린다.",
  },
  {
    poster: "qqGpVVZk2KD1lAvccgTU4Z6nh1H",
    backdrop: "2I1OFQJ0L9T0dpU6FobKFWV2PxX",
    intro:
      "기억을 잃은 채 우주선에서 깨어난 과학 교사. 빛을 잃어 가는 태양을 구할 단서를 찾던 중 예상 밖의 친구를 만난다.",
  },
];

export function dailyPicks(contents: HomeContent[], now: number) {
  const day = Math.floor((now + 9 * 3600000) / 86400000);
  const start = day % features.length;
  const rotation = [...features.slice(start), ...features.slice(0, start)];
  const picks = rotation.flatMap((feature) => {
    const content = contents.find((item) =>
      item.posterImageUrl
        ?.split("?")[0]
        .endsWith("/" + feature.poster + ".jpg"),
    );
    return content ? [{ content, feature }] : [];
  });
  const remaining = contents
    .filter((item) => !picks.some((pick) => pick.content === item))
    .sort((a, b) => a.contentId - b.contentId);
  const offset = day % (remaining.length || 1);
  return [
    ...picks,
    ...[...remaining.slice(offset), ...remaining.slice(0, offset)].map(
      (content) => ({ content, feature: undefined }),
    ),
  ].slice(0, 3);
}
