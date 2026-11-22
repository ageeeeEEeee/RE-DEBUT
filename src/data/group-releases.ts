import type { RecordItem } from './catalog.ts';

export type Release = [
  id: string, date: string, title: string, kind: RecordItem['kind'], source: string,
  artwork: string, description?: string, members?: string[]
];

export const seventeenReleases: Release[] = [
  ["seventeen-debut","2015-05-26","SEVENTEEN 正式出道","活动","https://www.pledis.co.kr/artist/detail/seventeen/profile/","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts//c6qz3juzkv.png","PLEDIS 将这一天列为正式出道日。图片采用首张迷你专辑《17 CARAT》的封面，专辑于 5 月 29 日发行。"],
  ["seventeen-17-carat","2015-05-29","17 CARAT","专辑","https://www.youtube.com/watch?v=9rUFQJrCT7M","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts//c6qz3juzkv.png","首张迷你专辑正式发行，主打曲为《Adore U》。发行日期以官方 MV 说明为准。"],
  ["seventeen-boys-be","2015-09-11","BOYS BE","专辑","https://www.seventeen-17.jp/posts/discography/svvwbb","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts//2xkxdw1fsb.png"],
  ["seventeen-love-letter","2016-04-25","LOVE&LETTER","专辑","https://www.seventeen-17.jp/posts/discography/umvmfo","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts//dkrfhrglqw.png"],
  ["seventeen-love-letter-repackage","2016-07-04","Love & Letter (Repackage)","专辑","https://www.seventeen-17.jp/posts/discography/gvsigi","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts//vdtzwwuzqf.png"],
  ["seventeen-going-seventeen","2016-12-05","Going Seventeen","专辑","https://www.seventeen-17.jp/posts/discography/uljcbk","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts//ce5iscnq87.png"],
  ["seventeen-al1","2017-05-22","Al1","专辑","https://www.seventeen-17.jp/posts/discography/nybkvw","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts//mqo9vbnama.png"],
  ["seventeen-teen-age","2017-11-06","TEEN, AGE","专辑","https://www.seventeen-17.jp/posts/discography/uzukap","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts//e9jfoyr0sb.png"],
  ["seventeen-directors-cut","2018-02-05","DIRECTOR'S CUT","专辑","https://www.seventeen-17.jp/posts/discography/dpcpat","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts/1573/cgqz64m4lr.png"],
  ["seventeen-you-make-my-day","2018-07-16","YOU MAKE MY DAY","专辑","https://www.seventeen-17.jp/posts/discography/tvgqhs","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts//3r71p2ajc3.png"],
  ["seventeen-you-made-my-dawn","2019-01-21","YOU MADE MY DAWN","专辑","https://www.seventeen-17.jp/posts/discography/xpgmhf","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts//wgnmx15jcc.jpg"],
  ["seventeen-an-ode","2019-09-16","An Ode","专辑","https://www.seventeen-17.jp/posts/discography/mnqvfc","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts/7556/xiqmbk4ei8.jpg"],
  ["seventeen-heng-garae","2020-06-22","Heng:garae","专辑","https://www.seventeen-17.jp/posts/discography/pznrxa","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts//bavkcmfg2y.jpg"],
  ["seventeen-semicolon","2020-10-19","; [Semicolon]","专辑","https://www.seventeen-17.jp/posts/discography/uxevdk","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts/23929/arhzt4osp5.jpg"],
  ["seventeen-your-choice","2021-06-18","Your Choice","专辑","https://www.seventeen-17.jp/posts/discography/acyyeq","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts//wxq1bj4xdh.jpg"],
  ["seventeen-attacca","2021-10-22","Attacca","专辑","https://www.seventeen-17.jp/posts/discography/oamarv","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts/44010/cbxxpxuzmm.jpg"],
  ["seventeen-face-the-sun","2022-05-27","Face the Sun","专辑","https://www.seventeen-17.jp/posts/discography/hrhcnu","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts/53027/tmiekccjii.jpg"],
  ["seventeen-sector-17","2022-07-18","SECTOR 17","专辑","https://www.seventeen-17.jp/posts/discography/atwpya","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts/57339/1ddtu7qwyz.jpg"],
  ["seventeen-fml","2023-04-24","FML","专辑","https://www.seventeen-17.jp/posts/discography/xmsjsm","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts/69601/tkjqj0yrdu.jpg"],
  ["seventeen-seventeenth-heaven","2023-10-23","SEVENTEENTH HEAVEN","专辑","https://www.seventeen-17.jp/posts/discography/smakmm","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts/77400/wpf5mnfj8c.jpg"],
  ["seventeen-17-is-right-here","2024-04-29","17 IS RIGHT HERE","专辑","https://www.seventeen-17.jp/posts/discography/dkmcme","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts/85268/q17bwceyoj.jpg"],
  ["seventeen-spill-the-feels","2024-10-14","SPILL THE FEELS","专辑","https://www.seventeen-17.jp/posts/discography/xlrnjm","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts/90690/jcehpbc4mc.jpg"],
  ["seventeen-happy-burstday","2025-05-26","HAPPY BURSTDAY","专辑","https://www.seventeen-17.jp/posts/discography/incaiv","https://s3-ap-northeast-1.amazonaws.com/pf-web/fanclubs/15/posts/99639/7wsvdqumet.jpg"]
];
export const blackpinkReleases: Release[] = [
  ["blackpink-square-one","2016-08-08","SQUARE ONE","专辑","https://www.ygfamily.com/en/artists/blackpink/discography/228","https://www.ygfamily.com/contents/images/2023/04/blackpink-album-squareone.jpg"],
  ["blackpink-square-two","2016-11-01","SQUARE TWO","专辑","https://www.ygfamily.com/en/artists/blackpink/discography/231","https://www.ygfamily.com/contents/images/2023/05/blackpink-album-squaretwo_3.jpg"],
  ["blackpink-as-if-its-your-last","2017-06-22","AS IF IT’S YOUR LAST","单曲","https://www.ygfamily.com/en/artists/blackpink/discography/234","https://www.ygfamily.com/contents/images/2023/04/blackpink-album-asifitsyourlast.jpg"],
  ["blackpink-square-up","2018-06-15","SQUARE UP","专辑","https://www.ygfamily.com/en/artists/blackpink/discography/237","https://www.ygfamily.com/contents/images/2023/04/blackpink-album-squareup.jpg"],
  ["blackpink-kill-this-love","2019-04-05","KILL THIS LOVE","专辑","https://www.ygfamily.com/en/artists/blackpink/discography/240","https://www.ygfamily.com/contents/images/2023/04/blackpink-album-killthislove.jpg"],
  ["blackpink-how-you-like-that","2020-06-26","How You Like That","单曲","https://www.ygfamily.com/en/artists/blackpink/discography/243","https://www.ygfamily.com/contents/images/2023/04/blackpink-album-howyoulikethat.jpg"],
  ["blackpink-ice-cream","2020-08-28","Ice Cream (with Selena Gomez)","单曲","https://www.ygfamily.com/en/artists/blackpink/discography/246","https://www.ygfamily.com/contents/images/2023/04/blackpink-album-icecream.jpg"],
  ["blackpink-the-album","2020-10-02","THE ALBUM","专辑","https://www.ygfamily.com/en/artists/blackpink/discography/249","https://www.ygfamily.com/contents/images/2023/04/blackpink-album-thealbum.jpg"],
  ["blackpink-pink-venom","2022-08-19","Pink Venom","单曲","https://www.ygfamily.com/en/artists/blackpink/discography/252","https://www.ygfamily.com/contents/images/2023/04/blackpink-album-pinkvenom.jpg"],
  ["blackpink-born-pink","2022-09-16","BORN PINK","专辑","https://www.ygfamily.com/en/artists/blackpink/discography/255","https://www.ygfamily.com/contents/images/2023/04/blackpink-album-bornpink.jpg"],
  ["blackpink-jump","2025-07-11","JUMP","单曲","https://www.ygfamily.com/en/artists/blackpink/discography/1632","https://www.ygfamily.com/contents/images/2025/07/cover%28960x960%29_1.jpg"],
  ["blackpink-deadline","2026-02-27","DEADLINE","专辑","https://www.ygfamily.com/en/artists/blackpink/discography/1651","https://www.ygfamily.com/contents/images/2026/02/cover%28960x960%29.jpg"]
];

export const itzyReleases: Release[] = [
  ["itzy-different","2019-02-12","IT’z Different","单曲","https://itzy.jype.com/discography/ig7wv69u","https://itzy.jype.com/_next/image?url=https%3A%2F%2Fd1meds70430yck.cloudfront.net%2Fartist%2Fitzy%2F9acb66dbf7944c88a604feac448d7e65-IT%25E2%2580%2599z%2520Different.jpg&w=384&q=75"],
  ["itzy-icy","2019-07-29","IT'z ICY","专辑","https://itzy.jype.com/discography/k8onosy8","https://itzy.jype.com/_next/image?url=https%3A%2F%2Fd1meds70430yck.cloudfront.net%2Fartist%2Fitzy%2F91b54dd93dd2464a8b74e28e39d3225f-IT%2527z%2520ICY.jpg&w=384&q=75"],
  ["itzy-me","2020-03-09","IT'z ME","专辑","https://itzy.jype.com/discography/laabpa42","https://itzy.jype.com/_next/image?url=https%3A%2F%2Fd1meds70430yck.cloudfront.net%2Fartist%2Fitzy%2FWANNABE.jpg&w=384&q=75"],
  ["itzy-not-shy","2020-08-17","Not Shy","专辑","https://itzy.jype.com/discography/lkr70fla","https://itzy.jype.com/_next/image?url=https%3A%2F%2Fd1meds70430yck.cloudfront.net%2Fartist%2Fitzy%2Fc634c053a9944da590bdd4e25873c9af-Not-Shy-ONLINECOVER.jpg&w=384&q=75"],
  ["itzy-guess-who","2021-04-30","GUESS WHO","专辑","https://itzy.jype.com/discography/76d75hbr","https://itzy.jype.com/_next/image?url=https%3A%2F%2Fd1meds70430yck.cloudfront.net%2Fartist%2Fitzy%2F92e81f5e06a44c96b8777382fa83b653-Guesswho-onlinecover-fans.jpg&w=384&q=75"],
  ["itzy-crazy-in-love","2021-09-24","CRAZY IN LOVE","专辑","https://itzy.jype.com/discography/ggq6ysxx","https://itzy.jype.com/_next/image?url=https%3A%2F%2Fd1meds70430yck.cloudfront.net%2Fartist%2Fitzy%2F0de5508275a348459f4fca8f25dde3f8-220939b337f146f8a75cc6cd0299cda5-ITZY_CRAZY%2520IN%2520LOVE_ONLINE%2520COVER_%25E1%2584%258E%25E1%2585%25AC%25E1%2584%258C%25E1%2585%25A9%25E1%2586%25BC.jpg&w=384&q=75"],
  ["itzy-checkmate","2022-07-15","CHECKMATE","专辑","https://itzy.jype.com/discography/44ansjf8","https://itzy.jype.com/_next/image?url=https%3A%2F%2Fd1meds70430yck.cloudfront.net%2Fartist%2Fitzy%2F5b251844d4324a038751998529279755-CHECKMATE.jpg&w=384&q=75"],
  ["itzy-boys-like-you","2022-10-21","Boys Like You","单曲","https://itzy.jype.com/discography/k12hwhbe","https://itzy.jype.com/_next/image?url=https%3A%2F%2Fd1meds70430yck.cloudfront.net%2Fartist%2Fitzy%2F125f68b2b20a481dbf03ef9d03560295-7ab0dd968f254899b2acc571af10cb43-ITZY---Boys-Like-You-1000.png&w=384&q=75"],
  ["itzy-cheshire","2022-11-30","CHESHIRE","专辑","https://itzy.jype.com/discography/gtijout2","https://itzy.jype.com/_next/image?url=https%3A%2F%2Fd1meds70430yck.cloudfront.net%2Fartist%2Fitzy%2F573573c4480c4c6d9cb64e919a1db81e-ea72325aff9140bdb11a93bf57c38b26-CHESHIRE_.jpg&w=384&q=75"],
  ["itzy-kill-my-doubt","2023-07-31","KILL MY DOUBT","专辑","https://itzy.jype.com/discography/r4uyqzku","https://itzy.jype.com/_next/image?url=https%3A%2F%2Fd1meds70430yck.cloudfront.net%2Fartist%2Fitzy%2F651dfb33f55248dd87339ba5d51d90ed-d05a2169be8b4462b1a7520964c1ff9c-KILL%2520MY%2520DOUBT.jpg&w=384&q=75"],
  ["itzy-born-to-be","2024-01-08","BORN TO BE","专辑","https://itzy.jype.com/discography/xjd1g7wf","https://itzy.jype.com/_next/image?url=https%3A%2F%2Fd1meds70430yck.cloudfront.net%2Fartist%2Fitzy%2Fa114fa05b12c4ecaa8544f4d9d5dccd6-4.%2520%25E1%2584%258F%25E1%2585%25A5%25E1%2584%2587%25E1%2585%25A5%2520%25E1%2584%258B%25E1%2585%25B5%25E1%2584%2586%25E1%2585%25B5%25E1%2584%258C%25E1%2585%25B5.jpg&w=384&q=75"],
  ["itzy-gold","2024-10-15","GOLD","专辑","https://itzy.jype.com/discography/554gui94","https://itzy.jype.com/_next/image?url=https%3A%2F%2Fd1meds70430yck.cloudfront.net%2Fartist%2Fitzy%2F63d3c4ed32194e3086fad4d3b566d5a3-ITZY-GOLD-ONLINECOVER.jpg&w=384&q=75"],
  ["itzy-girls-will-be-girls","2025-06-09","Girls Will Be Girls","专辑","https://itzy.jype.com/discography/6e9kxm1k","https://itzy.jype.com/_next/image?url=https%3A%2F%2Fd1meds70430yck.cloudfront.net%2Fartist%2Fitzy%2F40238fe336804dd493f6338291f2066e-gwbg.jpg&w=384&q=75"],
  ["itzy-tunnel-vision","2025-11-10","TUNNEL VISION","专辑","https://itzy.jype.com/discography/txddg5rg","https://itzy.jype.com/_next/image?url=https%3A%2F%2Fd1meds70430yck.cloudfront.net%2Fartist%2Fitzy%2Fa7cc88a42c7046c881b5707d219783df-%255BITZY%255D%2520Tunnel%2520Vision_Digital%2520Cover_1080.jpg&w=384&q=75"],
  ["itzy-motto","2026-05-18","Motto","专辑","https://itzy.jype.com/discography/heecdbgx","https://itzy.jype.com/_next/image?url=https%3A%2F%2Fd1meds70430yck.cloudfront.net%2Fartists%2Fitzy%2Falbums%2F1779094945667-50a9c69e.jpg&w=384&q=75"]
];
