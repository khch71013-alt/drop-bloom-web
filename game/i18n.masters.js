// 명화 퍼즐 and the museum, one line per language in the order of KEYS ('|' between them).
const KEYS = `title.masters title.museum
ms.title ms.intro ms.palette ms.tools ms.keys ms.regionsHead ms.finish ms.original ms.list ms.museum ms.regions ms.now ms.restartQ ms.result ms.hung ms.kept ms.yours ms.painting ms.toMuseum
ms.tool.drop ms.tool.blow ms.tool.tape ms.tool.salt ms.tool.alcohol ms.tool.mist ms.tool.dryer
ms.tip.drop ms.tip.blow ms.tip.tape ms.tip.salt ms.tip.alcohol ms.tip.mist ms.tip.dryer
ms.hintPick ms.hintHead ms.hintNone ms.hintTarget ms.hintDry ms.str.1 ms.str.2 ms.str.3 ms.str.4 ms.str.5 ms.hintNote ms.hintUse ms.hintOn
mu.title mu.how mu.walk mu.count mu.empty mu.paintedOn mu.lookKey mu.lookHow mu.left`.split(/\s+/);
const TEXT = {
  ko: `명화 퍼즐|내 미술관
명화 퍼즐|명화의 칸마다 그 그림의 색을 물감으로 만들어 채웁니다. 물감도 도구도 마음껏 쓰세요. 마르고 나서 원화의 색에 가까울수록 별이 많고, 완성한 그림은 내 미술관에 걸립니다.|물감|도구|화살표: 기울이기 · D: 말리기 · O: 원화 보기 · 숫자: 물감 · H: 배합 힌트 · Ctrl+Z: 되돌리기|칸|완성하기|원화 보기|그림 목록|내 미술관|{n}칸|지금 {s} · 색 차이 {d}|처음부터 다시 칠할까요? 지금 칠한 것은 사라집니다.|원화와의 색 차이 {d}.|내 미술관에 걸었습니다.|전에 칠한 그림이 더 좋아서 그쪽을 걸어 두었습니다.|내 그림|원화|미술관에서 보기
방울|빨대|테이프|소금|알코올|분무기|드라이어
누른 자리에 방울을 떨어뜨림|끌면 그 방향으로 물감을 불어 보냄|끌어서 붙이면 물이 넘지 못함, 누르면 뗌|누른 자리의 물과 물감을 빨아들여 결이 생김|누른 자리에서 물감이 사방으로 물러남|칸 전체를 다시 적심|누르고 있는 동안 말림
칸을 누르면 그 칸의 배합을 알려 줍니다 (그림 위에서 H)|칸 {n} 배합|이 칸의 배합은 아직 없습니다|원화|마르면|아주 연하게|연하게|보통|진하게|아주 진하게|칸 전체에 방울을 고르게 떨어뜨리세요. 번호는 왼쪽 물감 번호입니다.|이 배합으로 칠하기|배합 붓 사용 중
내 미술관|화면을 누르면 걷기 시작합니다. WASD나 화살표로 걷고 마우스로 둘러봅니다. Shift는 빠르게, 그림 앞에서 E나 클릭은 가까이 보기, Esc는 멈춤입니다.|걷기|걸린 그림 {n} / {total}|아직 칠하지 않은 그림|{d}에 칠함|E: 가까이 보기|누르거나 E, Esc로 돌아갑니다|왼쪽이 내 그림, 오른쪽이 원화`,
  en: `Masterpiece puzzles|My museum
Masterpiece puzzles|Fill each part of a famous painting with that painting's colour, mixed in watercolour. Use as much paint and as many tools as you like. The closer it dries to the original, the more stars, and every finished painting hangs in your museum.|Paint|Tools|Arrows: tilt · D: dry · O: original · numbers: paint · H: mix hint · Ctrl+Z: undo|Parts|Finish|Original|Paintings|My museum|{n} parts|Now {s} · colour difference {d}|Start this painting over? What you painted will be lost.|Colour difference from the original: {d}.|It now hangs in your museum.|Your earlier painting was better, so that one stays on the wall.|Yours|Original|See it in the museum
Drop|Straw|Tape|Salt|Alcohol|Spray|Dryer
Drops paint where you press|Drag to blow the paint that way|Drag to lay tape water cannot cross, press to peel|Drinks up water and paint where you press, leaving texture|Paint flees from where you press|Wets every part again|Dries while held
Click a part to see its mix (H over the painting)|Mix for part {n}|No mix for this part yet|Original|Dried|very light|light|medium|strong|very strong|Drop evenly over the whole part. The numbers are the paints on the left.|Paint with this mix|Mix brush on
My museum|Click to start walking. Walk with WASD or the arrows, look with the mouse. Shift to hurry, E or a click in front of a painting to look closer, Esc to stop.|Walk|Paintings on the walls: {n} / {total}|Not painted yet|Painted {d}|E: look closer|Click, E or Esc to go back|Left: yours · right: the original`,
  ja: `名画パズル|わたしの美術館
名画パズル|名画の区画ごとに、その絵の色を絵の具で作って塗ります。絵の具も道具も好きなだけ使えます。乾いたとき原画の色に近いほど星が増え、仕上げた絵はわたしの美術館に飾られます。|絵の具|道具|矢印: 傾ける · D: 乾かす · O: 原画 · 数字: 絵の具 · Ctrl+Z: 元に戻す|区画|仕上げる|原画を見る|作品一覧|わたしの美術館|{n}区画|いま {s} · 色の差 {d}|最初から塗り直しますか? いま塗ったものは消えます。|原画との色の差 {d}。|わたしの美術館に飾りました。|前に塗った絵のほうが良かったので、そちらを飾っています。|わたしの絵|原画|美術館で見る
しずく|ストロー|テープ|塩|アルコール|霧吹き|ドライヤー
押した所にしずくを落とす|ドラッグした向きに絵の具を吹く|ドラッグで貼ると水が越えない、押すとはがす|押した所の水と絵の具を吸って模様を作る|押した所から絵の具が四方へ逃げる|区画全体をもう一度濡らす|押している間乾かす
区画を押すと配合を教えます (絵の上でH)|区画 {n} の配合|この区画の配合はまだありません|原画|乾くと|ごく薄く|薄く|ふつう|濃く|ごく濃く|区画全体にしずくを均等に。番号は左の絵の具の番号です。|この配合で塗る|配合筆を使用中
わたしの美術館|画面を押すと歩き始めます。WASDか矢印で歩き、マウスで見回します。Shiftで速く、絵の前でEかクリックで近くで見る、Escで止まります。|歩く|飾った絵 {n} / {total}|まだ塗っていない絵|{d}に塗った|E: 近くで見る|クリック、E、Escで戻ります|左がわたしの絵、右が原画`,
  zh: `名画谜题|我的美术馆
名画谜题|用水彩调出名画每一块的颜色并填满。颜料和工具都可以随意使用。干透后越接近原画，星星越多，完成的画会挂进我的美术馆。|颜料|工具|方向键: 倾斜 · D: 吹干 · O: 原画 · 数字: 颜料 · Ctrl+Z: 撤销|色块|完成|看原画|画作列表|我的美术馆|{n} 块|现在 {s} · 色差 {d}|要从头重画吗？现在画的会消失。|与原画的色差 {d}。|已挂进我的美术馆。|之前画的更好，所以墙上留着那一幅。|我的画|原画|在美术馆里看
水滴|吸管|胶带|盐|酒精|喷壶|吹风机
在点的地方滴下颜料|拖动，把颜料朝那个方向吹|拖动贴上胶带，水过不去；点一下撕下|吸走点的地方的水和颜料，留下纹理|颜料从点的地方向四周退开|把所有色块再打湿|按住时吹干
点一个色块就能看到它的配方 (在画上按 H)|色块 {n} 的配方|这个色块还没有配方|原画|干后|很淡|淡|普通|浓|很浓|在整个色块里均匀地滴。数字是左边颜料的编号。|用这个配方画|正在用配方笔
我的美术馆|点画面开始走。用 WASD 或方向键走，用鼠标环顾。Shift 加快，在画前按 E 或点击可近看，Esc 停下。|开始走|墙上的画 {n} / {total}|还没画|画于 {d}|E: 近看|点击、E 或 Esc 返回|左边是我的画，右边是原画`,
  'zh-TW': `名畫謎題|我的美術館
名畫謎題|用水彩調出名畫每一塊的顏色並填滿。顏料和工具都可以隨意使用。乾透後越接近原畫，星星越多，完成的畫會掛進我的美術館。|顏料|工具|方向鍵: 傾斜 · D: 吹乾 · O: 原畫 · 數字: 顏料 · Ctrl+Z: 復原|色塊|完成|看原畫|畫作列表|我的美術館|{n} 塊|現在 {s} · 色差 {d}|要從頭重畫嗎？現在畫的會消失。|與原畫的色差 {d}。|已掛進我的美術館。|之前畫的更好，所以牆上留著那一幅。|我的畫|原畫|在美術館裡看
水滴|吸管|膠帶|鹽|酒精|噴壺|吹風機
在點的地方滴下顏料|拖曳，把顏料朝那個方向吹|拖曳貼上膠帶，水過不去；點一下撕下|吸走點的地方的水和顏料，留下紋理|顏料從點的地方向四周退開|把所有色塊再打濕|按住時吹乾
點一個色塊就能看到它的配方 (在畫上按 H)|色塊 {n} 的配方|這個色塊還沒有配方|原畫|乾後|很淡|淡|普通|濃|很濃|在整個色塊裡均勻地滴。數字是左邊顏料的編號。|用這個配方畫|正在用配方筆
我的美術館|點畫面開始走。用 WASD 或方向鍵走，用滑鼠環顧。Shift 加快，在畫前按 E 或點擊可近看，Esc 停下。|開始走|牆上的畫 {n} / {total}|還沒畫|畫於 {d}|E: 近看|點擊、E 或 Esc 返回|左邊是我的畫，右邊是原畫`,
  de: `Meisterwerk-Rätsel|Mein Museum
Meisterwerk-Rätsel|Fülle jedes Feld eines berühmten Gemäldes mit dessen Farbe, in Aquarell gemischt. Farbe und Werkzeuge so viel du willst. Je näher es getrocknet am Original ist, desto mehr Sterne, und jedes fertige Bild hängt in deinem Museum.|Farbe|Werkzeug|Pfeile: kippen · D: trocknen · O: Original · Zahlen: Farbe · Strg+Z: zurück|Felder|Fertigstellen|Original|Gemälde|Mein Museum|{n} Felder|Jetzt {s} · Farbabstand {d}|Dieses Bild neu beginnen? Das Gemalte geht verloren.|Farbabstand zum Original: {d}.|Es hängt jetzt in deinem Museum.|Dein früheres Bild war besser, es bleibt an der Wand.|Deins|Original|Im Museum ansehen
Tropfen|Strohhalm|Band|Salz|Alkohol|Sprüher|Föhn
Tropft Farbe, wo du drückst|Ziehen bläst die Farbe in diese Richtung|Ziehen klebt Band, über das kein Wasser kommt; Drücken löst es|Saugt Wasser und Farbe an der Stelle auf und hinterlässt Struktur|Die Farbe weicht von der Stelle zurück|Macht alle Felder wieder nass|Trocknet, solange gedrückt
Klicke ein Feld für seine Mischung (H über dem Bild)|Mischung für Feld {n}|Für dieses Feld gibt es noch keine Mischung|Original|Getrocknet|sehr hell|hell|mittel|kräftig|sehr kräftig|Gleichmäßig über das ganze Feld tropfen. Die Zahlen sind die Farben links.|Mit dieser Mischung malen|Mischpinsel aktiv
Mein Museum|Klicke, um loszugehen. Gehen mit WASD oder Pfeilen, umsehen mit der Maus. Umschalt für schneller, E oder Klick vor einem Bild zum Nähertreten, Esc zum Anhalten.|Losgehen|Bilder an der Wand: {n} / {total}|Noch nicht gemalt|Gemalt am {d}|E: näher ansehen|Klick, E oder Esc zurück|Links deins, rechts das Original`,
  fr: `Énigmes de chefs-d’œuvre|Mon musée
Énigmes de chefs-d’œuvre|Remplissez chaque zone d’un tableau célèbre avec sa couleur, mélangée à l’aquarelle. Peinture et outils à volonté. Plus il sèche près de l’original, plus il y a d’étoiles, et chaque tableau fini rejoint votre musée.|Peinture|Outils|Flèches : incliner · D : sécher · O : original · chiffres : peinture · Ctrl+Z : annuler|Zones|Terminer|Original|Tableaux|Mon musée|{n} zones|Maintenant {s} · écart de couleur {d}|Recommencer ce tableau ? Ce qui est peint sera perdu.|Écart de couleur avec l’original : {d}.|Il est accroché dans votre musée.|Votre version précédente était meilleure, elle reste au mur.|Le vôtre|L’original|Voir au musée
Goutte|Paille|Ruban|Sel|Alcool|Vaporisateur|Sèche-cheveux
Dépose une goutte où vous cliquez|Glissez pour souffler la peinture dans ce sens|Glissez pour poser un ruban que l’eau ne franchit pas, cliquez pour le retirer|Boit l’eau et la peinture à cet endroit et laisse une texture|La peinture fuit l’endroit cliqué|Remouille toutes les zones|Sèche tant que maintenu
Cliquez une zone pour voir son mélange (H sur le tableau)|Mélange de la zone {n}|Pas encore de mélange pour cette zone|Original|Une fois sec|très léger|léger|moyen|soutenu|très soutenu|Déposez des gouttes régulièrement sur toute la zone. Les numéros sont les couleurs à gauche.|Peindre avec ce mélange|Pinceau mélange actif
Mon musée|Cliquez pour marcher. ZQSD/WASD ou flèches pour avancer, la souris pour regarder. Maj pour aller plus vite, E ou un clic devant un tableau pour s’approcher, Échap pour s’arrêter.|Marcher|Tableaux aux murs : {n} / {total}|Pas encore peint|Peint le {d}|E : regarder de près|Clic, E ou Échap pour revenir|À gauche le vôtre, à droite l’original`,
  es: `Puzles de obras maestras|Mi museo
Puzles de obras maestras|Rellena cada zona de un cuadro famoso con su color, mezclado en acuarela. Pintura y herramientas sin límite. Cuanto más se acerque al original al secarse, más estrellas, y cada cuadro terminado cuelga en tu museo.|Pintura|Herramientas|Flechas: inclinar · D: secar · O: original · números: pintura · Ctrl+Z: deshacer|Zonas|Terminar|Original|Cuadros|Mi museo|{n} zonas|Ahora {s} · diferencia de color {d}|¿Empezar este cuadro de nuevo? Se perderá lo pintado.|Diferencia de color con el original: {d}.|Ya cuelga en tu museo.|Tu versión anterior era mejor, así que sigue en la pared.|El tuyo|El original|Verlo en el museo
Gota|Pajita|Cinta|Sal|Alcohol|Rociador|Secador
Deja caer pintura donde pulsas|Arrastra para soplar la pintura hacia allí|Arrastra para poner cinta que el agua no cruza; pulsa para quitarla|Bebe agua y pintura donde pulsas y deja textura|La pintura huye de donde pulsas|Vuelve a mojar todas las zonas|Seca mientras lo mantienes
Pulsa una zona para ver su mezcla (H sobre el cuadro)|Mezcla de la zona {n}|Aún no hay mezcla para esta zona|Original|Seco|muy suave|suave|medio|intenso|muy intenso|Deja caer gotas por igual en toda la zona. Los números son las pinturas de la izquierda.|Pintar con esta mezcla|Pincel de mezcla activo
Mi museo|Haz clic para caminar. WASD o flechas para andar, el ratón para mirar. Mayús para ir rápido, E o clic ante un cuadro para acercarte, Esc para parar.|Caminar|Cuadros en las paredes: {n} / {total}|Aún sin pintar|Pintado el {d}|E: mirar de cerca|Clic, E o Esc para volver|Izquierda el tuyo, derecha el original`,
  pt: `Quebra-cabeças de obras-primas|Meu museu
Quebra-cabeças de obras-primas|Preencha cada área de uma pintura famosa com a cor dela, misturada em aquarela. Tinta e ferramentas à vontade. Quanto mais perto do original depois de seco, mais estrelas, e cada pintura terminada vai para o seu museu.|Tinta|Ferramentas|Setas: inclinar · D: secar · O: original · números: tinta · Ctrl+Z: desfazer|Áreas|Terminar|Original|Pinturas|Meu museu|{n} áreas|Agora {s} · diferença de cor {d}|Recomeçar esta pintura? O que foi pintado será perdido.|Diferença de cor do original: {d}.|Ela já está no seu museu.|Sua versão anterior era melhor, então ela continua na parede.|A sua|O original|Ver no museu
Gota|Canudo|Fita|Sal|Álcool|Borrifador|Secador
Pinga tinta onde você clica|Arraste para soprar a tinta naquela direção|Arraste para pôr fita que a água não cruza; clique para tirar|Bebe água e tinta onde você clica e deixa textura|A tinta foge de onde você clica|Molha todas as áreas de novo|Seca enquanto segurado
Clique numa área para ver a mistura (H sobre a pintura)|Mistura da área {n}|Ainda não há mistura para esta área|Original|Seco|bem clara|clara|média|forte|bem forte|Pingue gotas por igual na área toda. Os números são as tintas à esquerda.|Pintar com esta mistura|Pincel de mistura ativo
Meu museu|Clique para começar a andar. WASD ou setas para andar, o mouse para olhar. Shift para ir rápido, E ou clique diante de um quadro para chegar perto, Esc para parar.|Andar|Quadros nas paredes: {n} / {total}|Ainda não pintado|Pintado em {d}|E: ver de perto|Clique, E ou Esc para voltar|À esquerda o seu, à direita o original`,
  ru: `Головоломки по шедеврам|Мой музей
Головоломки по шедеврам|Заполните каждую часть знаменитой картины её цветом, смешанным акварелью. Краски и инструменты без ограничений. Чем ближе высохший цвет к оригиналу, тем больше звёзд, а каждая готовая картина висит в вашем музее.|Краска|Инструменты|Стрелки: наклон · D: сушить · O: оригинал · цифры: краска · Ctrl+Z: отменить|Части|Завершить|Оригинал|Картины|Мой музей|частей: {n}|Сейчас {s} · разница цвета {d}|Начать картину заново? Нарисованное пропадёт.|Разница цвета с оригиналом: {d}.|Картина висит в вашем музее.|Прежняя версия была лучше, она остаётся на стене.|Ваша|Оригинал|Посмотреть в музее
Капля|Трубочка|Лента|Соль|Спирт|Пульверизатор|Фен
Капает краску туда, где нажали|Проведите, чтобы сдуть краску в ту сторону|Проведите, чтобы наклеить ленту, которую вода не перейдёт; нажмите, чтобы снять|Впитывает воду и краску в месте нажатия, оставляя фактуру|Краска отступает от места нажатия|Снова смачивает все части|Сушит, пока нажато
Нажмите на часть, чтобы увидеть смесь (H над картиной)|Смесь для части {n}|Для этой части смеси пока нет|Оригинал|Высохнет|очень светло|светло|средне|насыщенно|очень насыщенно|Капайте равномерно по всей части. Номера — краски слева.|Писать этой смесью|Смешивающая кисть включена
Мой музей|Щёлкните, чтобы идти. WASD или стрелки — ходьба, мышь — обзор. Shift — быстрее, E или щелчок у картины — рассмотреть, Esc — стоп.|Идти|Картин на стенах: {n} / {total}|Ещё не нарисована|Нарисована {d}|E: рассмотреть|Щелчок, E или Esc — назад|Слева ваша, справа оригинал`,
};
export const MASTERS = Object.fromEntries(Object.entries(TEXT).map(([l, s]) => {
  const v = s.split(/[|\n]/);
  if (v.length !== KEYS.length) console.error('i18n.masters', l, v.length, KEYS.length);
  return [l, Object.fromEntries(KEYS.map((k, i) => [k, v[i]]))];
}));

// 12-10: stars → 원본과의 싱크율, three hints a painting. These replace ms.now / ms.result and add the new keys.
const SYNC_KEYS = ['ms.now', 'ms.result', 'ms.listSum', 'mu.sync', 'ms.hintReveal', 'ms.hintOut'];
const SYNC_TEXT = {
  ko: ['원본과의 싱크율 {p}%', '원본과의 싱크율 {p}%.', '완성 {n} / {total} · 평균 싱크율 {p}%', '싱크율 {p}%', '힌트 보기 (남은 힌트 {n} / {total})', '이 그림의 힌트 {n}개를 모두 썼습니다'],
  en: ['Sync with the original: {p}%', 'Sync with the original: {p}%.', 'Finished {n} / {total} · average sync {p}%', 'Sync {p}%', 'Show the hint ({n} / {total} left)', 'This painting\'s {n} hints are used up'],
  ja: ['原画とのシンクロ率 {p}%', '原画とのシンクロ率 {p}%。', '完成 {n} / {total} · 平均シンクロ率 {p}%', 'シンクロ率 {p}%', 'ヒントを見る (残り {n} / {total})', 'この絵のヒント{n}つを使い切りました'],
  zh: ['与原画的吻合度 {p}%', '与原画的吻合度 {p}%。', '完成 {n} / {total} · 平均吻合度 {p}%', '吻合度 {p}%', '查看提示 (剩余 {n} / {total})', '这幅画的 {n} 个提示已用完'],
  'zh-TW': ['與原畫的吻合度 {p}%', '與原畫的吻合度 {p}%。', '完成 {n} / {total} · 平均吻合度 {p}%', '吻合度 {p}%', '查看提示 (剩餘 {n} / {total})', '這幅畫的 {n} 個提示已用完'],
  de: ['Übereinstimmung mit dem Original: {p}%', 'Übereinstimmung mit dem Original: {p}%.', 'Fertig {n} / {total} · im Schnitt {p}%', 'Übereinstimmung {p}%', 'Tipp zeigen (noch {n} / {total})', 'Die {n} Tipps dieses Bildes sind verbraucht'],
  fr: ['Concordance avec l’original : {p} %', 'Concordance avec l’original : {p} %.', 'Terminés {n} / {total} · concordance moyenne {p} %', 'Concordance {p} %', 'Voir l’indice (reste {n} / {total})', 'Les {n} indices de ce tableau sont épuisés'],
  es: ['Coincidencia con el original: {p}%', 'Coincidencia con el original: {p}%.', 'Terminados {n} / {total} · coincidencia media {p}%', 'Coincidencia {p}%', 'Ver la pista (quedan {n} / {total})', 'Las {n} pistas de este cuadro se han agotado'],
  pt: ['Sintonia com o original: {p}%', 'Sintonia com o original: {p}%.', 'Prontas {n} / {total} · sintonia média {p}%', 'Sintonia {p}%', 'Ver a dica (restam {n} / {total})', 'As {n} dicas desta pintura acabaram'],
  ru: ['Совпадение с оригиналом: {p}%', 'Совпадение с оригиналом: {p}%.', 'Готово {n} / {total} · среднее совпадение {p}%', 'Совпадение {p}%', 'Показать подсказку (осталось {n} / {total})', 'Все {n} подсказки этой картины использованы'],
};
for (const [l, v] of Object.entries(SYNC_TEXT)) SYNC_KEYS.forEach((k, j) => { MASTERS[l][k] = v[j]; });

// 12-10: 칠하던 그림 이어 하기
const RESUME_KEYS = ['ms.inProgress', 'ms.resumed', 'ms.continue'];
const RESUME_TEXT = {
  ko: ['칠하는 중 · {p}%', '칠하던 그대로 이어서 엽니다', '이어 칠하기: {title}'],
  en: ['In progress · {p}%', 'Opened where you left it', 'Carry on: {title}'],
  ja: ['塗りかけ · {p}%', '塗りかけのまま開きました', '続きを塗る: {title}'],
  zh: ['正在画 · {p}%', '从上次停下的地方继续', '继续画: {title}'],
  'zh-TW': ['正在畫 · {p}%', '從上次停下的地方繼續', '繼續畫: {title}'],
  de: ['Angefangen · {p}%', 'Dort geöffnet, wo du aufgehört hast', 'Weitermalen: {title}'],
  fr: ['En cours · {p} %', 'Rouvert là où vous l’aviez laissé', 'Reprendre : {title}'],
  es: ['A medias · {p}%', 'Abierto donde lo dejaste', 'Seguir pintando: {title}'],
  pt: ['Em andamento · {p}%', 'Aberto de onde você parou', 'Continuar: {title}'],
  ru: ['В работе · {p}%', 'Открыто там, где вы остановились', 'Продолжить: {title}'],
};
for (const [l, v] of Object.entries(RESUME_TEXT)) RESUME_KEYS.forEach((k, j) => { MASTERS[l][k] = v[j]; });

// 12-10: 미술관 꾸미기, 완성 연출
const FX_KEYS = ['mu.decorate', 'mu.wall', 'mu.floor', 'mu.frameH', 'mu.light', 'mu.props', 'mu.plants', 'mu.sculptures', 'mu.benches', 'mu.f.wood', 'mu.f.marble', 'mu.f.dark', 'mu.fr.gold', 'mu.fr.wood', 'mu.fr.black', 'mu.fr.white', 'mu.l.day', 'mu.l.warm', 'mu.l.evening', 'mu.frameKey', 'mu.newHung', 'mu.close', 'ms.best', 'ms.firstDone'];
const FX_TEXT = {
  ko: ['미술관 꾸미기', '벽 색', '바닥', '액자', '조명', '소품', '화분', '조각상', '벤치', '나무', '대리석', '짙은 나무', '금빛', '나무', '검정', '흰색', '낮', '따뜻하게', '저녁', 'F: 이 그림 액자 바꾸기', '새로 걸린 그림: {title}', '닫기', '최고 기록!', '첫 완성!'],
  en: ['Decorate', 'Walls', 'Floor', 'Frames', 'Light', 'Props', 'Plants', 'Sculptures', 'Benches', 'Wood', 'Marble', 'Dark wood', 'Gold', 'Wood', 'Black', 'White', 'Day', 'Warm', 'Evening', 'F: change this frame', 'Newly hung: {title}', 'Close', 'New best!', 'First finish!'],
  ja: ['美術館を飾る', '壁の色', '床', '額縁', '照明', '小物', '鉢植え', '彫刻', 'ベンチ', '木', '大理石', '濃い木', '金', '木', '黒', '白', '昼', '暖かく', '夕方', 'F: この額を替える', '新しく飾った絵: {title}', '閉じる', '最高記録!', '初めての完成!'],
  zh: ['布置美术馆', '墙色', '地板', '画框', '灯光', '摆设', '盆栽', '雕塑', '长椅', '木', '大理石', '深色木', '金色', '木', '黑', '白', '白天', '暖光', '傍晚', 'F: 更换这幅画框', '新挂上的画: {title}', '关闭', '新纪录!', '首次完成!'],
  'zh-TW': ['布置美術館', '牆色', '地板', '畫框', '燈光', '擺設', '盆栽', '雕塑', '長椅', '木', '大理石', '深色木', '金色', '木', '黑', '白', '白天', '暖光', '傍晚', 'F: 更換這幅畫框', '新掛上的畫: {title}', '關閉', '新紀錄!', '首次完成!'],
  de: ['Einrichten', 'Wände', 'Boden', 'Rahmen', 'Licht', 'Dekor', 'Pflanzen', 'Skulpturen', 'Bänke', 'Holz', 'Marmor', 'Dunkles Holz', 'Gold', 'Holz', 'Schwarz', 'Weiß', 'Tag', 'Warm', 'Abend', 'F: diesen Rahmen ändern', 'Neu aufgehängt: {title}', 'Schließen', 'Neuer Bestwert!', 'Zum ersten Mal fertig!'],
  fr: ['Décorer', 'Murs', 'Sol', 'Cadres', 'Lumière', 'Objets', 'Plantes', 'Sculptures', 'Bancs', 'Bois', 'Marbre', 'Bois foncé', 'Doré', 'Bois', 'Noir', 'Blanc', 'Jour', 'Chaleureux', 'Soir', 'F : changer ce cadre', 'Nouvellement accroché : {title}', 'Fermer', 'Nouveau record !', 'Premier tableau fini !'],
  es: ['Decorar', 'Paredes', 'Suelo', 'Marcos', 'Luz', 'Objetos', 'Plantas', 'Esculturas', 'Bancos', 'Madera', 'Mármol', 'Madera oscura', 'Dorado', 'Madera', 'Negro', 'Blanco', 'Día', 'Cálida', 'Tarde', 'F: cambiar este marco', 'Recién colgado: {title}', 'Cerrar', '¡Nuevo récord!', '¡Primer cuadro terminado!'],
  pt: ['Decorar', 'Paredes', 'Piso', 'Molduras', 'Luz', 'Objetos', 'Plantas', 'Esculturas', 'Bancos', 'Madeira', 'Mármore', 'Madeira escura', 'Dourada', 'Madeira', 'Preta', 'Branca', 'Dia', 'Quente', 'Noite', 'F: trocar esta moldura', 'Recém-pendurado: {title}', 'Fechar', 'Novo recorde!', 'Primeira pintura pronta!'],
  ru: ['Обустроить', 'Стены', 'Пол', 'Рамы', 'Свет', 'Предметы', 'Растения', 'Скульптуры', 'Скамейки', 'Дерево', 'Мрамор', 'Тёмное дерево', 'Золото', 'Дерево', 'Чёрная', 'Белая', 'День', 'Тёплый', 'Вечер', 'F: сменить эту раму', 'Новая на стене: {title}', 'Закрыть', 'Новый рекорд!', 'Первая готовая картина!'],
};
for (const [l, v] of Object.entries(FX_TEXT)) FX_KEYS.forEach((k, j) => { MASTERS[l][k] = v[j]; });

// 12-11: the museum hangs a finished painting from {hang}% sync up; sync judges colour only (any technique is fine)
const HANG_KEYS = ['ms.intro', 'ms.hung', 'ms.kept', 'ms.needHang', 'ms.keepGoing', 'ms.hangLine'];
const HANG_TEXT = {
  ko: ['명화의 칸마다 그 그림의 색을 물감으로 만들어 채웁니다. 물감도 도구도 기법도 마음껏 쓰세요. 마른 그림의 색이 원화와 얼마나 같은지가 싱크율이고, 싱크율 {hang}% 이상이면 내 미술관에 걸립니다.', '내 미술관에 걸었습니다.', '미술관에는 더 높은 기록이 걸려 있습니다.', '미술관에 걸려면 싱크율 {hang}% 이상이 필요합니다. 더 칠해서 올려 보세요.', '계속 칠하기', '미술관 기준 {hang}%'],
  en: ['Fill each part of a famous painting with that painting\'s colour, mixed in watercolour. Use any paint, tool or technique you like. Sync is how close the dried colours come to the original, and from {hang}% sync a painting hangs in your museum.', 'It now hangs in your museum.', 'Your museum keeps the higher score.', 'A painting needs {hang}% sync to hang in your museum. Keep painting to raise it.', 'Keep painting', 'Museum: {hang}%'],
  ja: ['名画の区画ごとに、その絵の色を絵の具で作って塗ります。絵の具も道具も技法も自由に使えます。乾いた色が原画にどれだけ近いかがシンクロ率で、{hang}%以上なら自分の美術館に飾られます。', '自分の美術館に飾りました。', '美術館にはもっと高い記録が飾られています。', '美術館に飾るにはシンクロ率{hang}%以上が必要です。塗り足して上げてみましょう。', '続けて塗る', '美術館の基準 {hang}%'],
  zh: ['用水彩调出名画每一块的颜色并填满。颜料、工具和技法都可以随意使用。干后的颜色与原画有多接近就是同步率,同步率达到 {hang}% 就会挂进你的美术馆。', '已挂进你的美术馆。', '美术馆里挂着更高的记录。', '同步率达到 {hang}% 才能挂进美术馆。继续画来提高吧。', '继续画', '美术馆标准 {hang}%'],
  'zh-TW': ['用水彩調出名畫每一塊的顏色並填滿。顏料、工具和技法都可以隨意使用。乾後的顏色與原畫有多接近就是同步率,同步率達到 {hang}% 就會掛進你的美術館。', '已掛進你的美術館。', '美術館裡掛著更高的紀錄。', '同步率達到 {hang}% 才能掛進美術館。繼續畫來提高吧。', '繼續畫', '美術館標準 {hang}%'],
  de: ['Fülle jeden Teil eines berühmten Gemäldes mit dessen Farbe, in Aquarell gemischt. Nutze Farben, Werkzeuge und Techniken, wie du willst. Die Übereinstimmung zeigt, wie nah die getrockneten Farben dem Original kommen; ab {hang}% hängt das Bild in deinem Museum.', 'Es hängt jetzt in deinem Museum.', 'Im Museum hängt der höhere Wert.', 'Für das Museum braucht ein Bild {hang}% Übereinstimmung. Male weiter, um sie zu erhöhen.', 'Weitermalen', 'Museum: {hang}%'],
  fr: ['Remplissez chaque partie d’un tableau célèbre avec sa couleur, mélangée à l’aquarelle. Utilisez peintures, outils et techniques à volonté. La synchro mesure à quel point les couleurs sèches approchent l’original ; dès {hang} %, le tableau est accroché dans votre musée.', 'Il est accroché dans votre musée.', 'Votre musée garde le meilleur score.', 'Il faut {hang} % de synchro pour accrocher un tableau dans votre musée. Continuez à peindre pour l’améliorer.', 'Continuer à peindre', 'Musée : {hang} %'],
  es: ['Rellena cada parte de un cuadro famoso con su color, mezclado en acuarela. Usa pinturas, herramientas y técnicas a tu gusto. La sincronía mide cuánto se acercan los colores secos al original; desde {hang}% el cuadro se cuelga en tu museo.', 'Ya cuelga en tu museo.', 'Tu museo conserva la puntuación más alta.', 'Un cuadro necesita {hang}% de sincronía para colgarse en tu museo. Sigue pintando para subirla.', 'Seguir pintando', 'Museo: {hang}%'],
  pt: ['Preencha cada parte de uma pintura famosa com a cor dela, misturada em aquarela. Use tintas, ferramentas e técnicas à vontade. A sincronia mede o quanto as cores secas se aproximam do original; a partir de {hang}% a pintura é pendurada no seu museu.', 'Agora está pendurada no seu museu.', 'Seu museu mantém a pontuação mais alta.', 'Uma pintura precisa de {hang}% de sincronia para ir ao seu museu. Continue pintando para aumentar.', 'Continuar pintando', 'Museu: {hang}%'],
  ru: ['Заполните каждую часть знаменитой картины её цветом, смешанным акварелью. Краски, инструменты и приёмы — какие угодно. Синхронность показывает, насколько высохшие цвета близки к оригиналу; от {hang}% картина висит в вашем музее.', 'Теперь она висит в вашем музее.', 'В музее висит более высокий результат.', 'Чтобы попасть в музей, нужна синхронность {hang}%. Продолжайте рисовать, чтобы поднять её.', 'Рисовать дальше', 'Музей: {hang}%'],
};
for (const [l, v] of Object.entries(HANG_TEXT)) HANG_KEYS.forEach((k, j) => { MASTERS[l][k] = v[j]; });

// 12-11: the dryer is gone (and D with it); 소용돌이 and 랩 주름 are in
const TOOL_KEYS = ['ms.keys', 'ms.tool.swirl', 'ms.tip.swirl', 'ms.tool.wrap', 'ms.tip.wrap'];
const TOOL_TEXT = {
  ko: ['화살표: 기울이기 · O: 원화 보기 · 숫자: 물감 · W: 맑은 물 · H: 배합 힌트 · Ctrl+Z: 되돌리기', '소용돌이', '누른 자리의 젖은 물감이 빙글빙글 돌며 대리석 무늬로 섞임', '랩 주름', '구긴 랩을 덮은 듯 물감이 주름 선으로 모여 결정 무늬가 생김'],
  en: ['Arrows: tilt · O: original · numbers: paint · W: clear water · H: mix hint · Ctrl+Z: undo', 'Swirl', 'Wet paint where you press turns round and marbles', 'Plastic wrap', 'Paint gathers into creases, as under crumpled plastic, leaving a crystal pattern'],
  ja: ['矢印: 傾ける · O: 原画 · 数字: 絵の具 · W: 水 · H: 配合ヒント · Ctrl+Z: 元に戻す', '渦巻き', '押した所の濡れた絵の具がくるくる回り、マーブル模様に混ざる', 'ラップ', 'くしゃくしゃのラップをかぶせたように絵の具がしわに集まり、結晶模様になる'],
  zh: ['方向键: 倾斜 · O: 原画 · 数字: 颜料 · W: 清水 · H: 调色提示 · Ctrl+Z: 撤销', '漩涡', '点的地方湿颜料打着旋混成大理石纹', '保鲜膜', '像盖上揉皱的保鲜膜, 颜料聚到褶皱里形成结晶纹'],
  'zh-TW': ['方向鍵: 傾斜 · O: 原畫 · 數字: 顏料 · W: 清水 · H: 調色提示 · Ctrl+Z: 復原', '漩渦', '點的地方濕顏料打著旋混成大理石紋', '保鮮膜', '像蓋上揉皺的保鮮膜, 顏料聚到皺褶裡形成結晶紋'],
  de: ['Pfeile: kippen · O: Original · Zahlen: Farbe · W: klares Wasser · H: Mischtipp · Strg+Z: zurück', 'Wirbel', 'Nasse Farbe an der Stelle dreht sich und marmoriert', 'Frischhaltefolie', 'Die Farbe sammelt sich in Falten wie unter zerknüllter Folie: ein Kristallmuster'],
  fr: ['Flèches : incliner · O : original · chiffres : peinture · W : eau claire · H : astuce · Ctrl+Z : annuler', 'Tourbillon', 'La peinture humide tourne sur place et se marbre', 'Film plastique', 'La peinture se rassemble dans les plis, comme sous un film froissé : un motif cristallin'],
  es: ['Flechas: inclinar · O: original · números: pintura · W: agua limpia · H: pista · Ctrl+Z: deshacer', 'Remolino', 'La pintura húmeda gira donde pulsas y se marmolea', 'Film plástico', 'La pintura se junta en los pliegues, como bajo plástico arrugado: un dibujo de cristales'],
  pt: ['Setas: inclinar · O: original · números: tinta · W: água limpa · H: dica · Ctrl+Z: desfazer', 'Redemoinho', 'A tinta molhada gira onde você clica e fica marmorizada', 'Filme plástico', 'A tinta se junta nas dobras, como sob plástico amassado: um padrão de cristais'],
  ru: ['Стрелки: наклон · O: оригинал · цифры: краска · W: чистая вода · H: подсказка · Ctrl+Z: отменить', 'Вихрь', 'Мокрая краска в месте нажатия закручивается и мраморится', 'Плёнка', 'Краска собирается в складки, как под смятой плёнкой: кристаллический узор'],
};
for (const [l, v] of Object.entries(TOOL_TEXT)) TOOL_KEYS.forEach((k, j) => { MASTERS[l][k] = v[j]; });

// 12-11: 들어올리기
const LIFT_TEXT = {
  ko: ['닦아내기', '들어올리기: 누르거나 끌면 그 칸의 물감을 빨아내 밝게 함 (젖은 물감은 잘, 마른 물감은 물감에 따라 조금씩)'],
  en: ['Lift', 'Press or drag to take paint up and lighten the part (wet paint readily, dried paint as much as the pigment lets go)'],
  ja: ['リフティング', '押すかドラッグで絵の具を吸い取って明るくする (濡れた絵の具はよく、乾いた絵の具は絵の具次第で少しずつ)'],
  zh: ['洗白', '点或拖动吸走颜料让这块变亮 (湿颜料容易, 干颜料看颜料一点点)'],
  'zh-TW': ['洗白', '點或拖動吸走顏料讓這塊變亮 (濕顏料容易, 乾顏料看顏料一點點)'],
  de: ['Lifting', 'Drücken oder ziehen nimmt Farbe auf und hellt auf (nasse Farbe leicht, trockene so weit das Pigment loslässt)'],
  fr: ['Enlever', 'Cliquez ou glissez pour reprendre la peinture et éclaircir (humide facilement, sèche selon le pigment)'],
  es: ['Levantar', 'Pulsa o arrastra para retirar pintura y aclarar (húmeda con facilidad, seca según el pigmento)'],
  pt: ['Levantar', 'Clique ou arraste para tirar tinta e clarear (molhada com facilidade, seca conforme o pigmento)'],
  ru: ['Снять краску', 'Нажмите или проведите, чтобы забрать краску и осветлить (мокрую легко, сухую — как позволит пигмент)'],
};
for (const [l, v] of Object.entries(LIFT_TEXT)) ['ms.tool.lift', 'ms.tip.lift'].forEach((k, j) => { MASTERS[l][k] = v[j]; });

// 12-11: tool names short enough for the tool panel's one line (the tooltips keep the full words)
const SHORT = {
  en: { 'ms.tool.wrap': 'Wrap' },
  ja: { 'ms.tool.lift': 'リフト', 'ms.tool.alcohol': 'アルコ' },
  de: { 'ms.tool.blow': 'Pusten', 'ms.tool.wrap': 'Folie' },
  fr: { 'ms.tool.mist': 'Brume', 'ms.tool.wrap': 'Film' },
  es: { 'ms.tool.wrap': 'Film' },
  pt: { 'ms.tool.mist': 'Névoa', 'ms.tool.swirl': 'Giro', 'ms.tool.wrap': 'Filme' },
  ru: { 'ms.tool.lift': 'Снятие', 'ms.tool.mist': 'Спрей' },
};
for (const [l, v] of Object.entries(SHORT)) Object.assign(MASTERS[l], v);

// 12-12: 마스킹액, 뿌리기, 휴지 찍기, 그러데이션 칠, 마른 붓 (name, tooltip)
const FIVE = {
  ko: { mask: ['마스킹액', '마스킹액: 끌어서 선, 눌러서 점. 그 자리는 칠이 안 묻고 완성할 때 벗겨져 흰 종이가 드러남. 다시 누르면 지움. 마른 곳에 바를 것. Shift를 누르고 끌면 곧은 선'], spatter: ['뿌리기', '뿌리기: 지금 고른 물감(또는 맑은 물)을 칫솔로 튕기듯 그 칸에 점점이 흩뿌림'], blot: ['휴지', '휴지 찍기: 구긴 휴지로 젖은 물감을 눌러 구름 같은 얼룩무늬로 덜어냄'], grad: ['바림', '바림(그러데이션): 그 칸 전체를 칠함. 끈 시작점은 진하고 끝으로 갈수록 옅어짐 (누르기만 하면 고르게)'], dry: ['마른 붓', '마른 붓: 물기 없는 붓으로 끌면 종이 결에만 물감이 걸려 거칠게 반짝이는 자국이 남음'] },
  en: { mask: ['Mask', 'Masking fluid: drag for a line, press for a dot. Paint keeps off it; it peels off when you finish, leaving white paper. Press it again to rub it off. Lay it on dry paper. Hold Shift for a straight line.'], spatter: ['Spatter', 'Spatter: flick the paint you hold (or clean water) over the part in dots, like off a toothbrush'], blot: ['Tissue', 'Tissue blot: press crumpled tissue on wet paint to lift it in a cloudy mottle'], grad: ['Gradient', 'Graded wash: paints the whole part, strong where the drag starts and paler toward its end (just press for a flat wash)'], dry: ['Dry', 'Dry brush: drag a nearly dry brush and the paint catches only on the paper\'s grain, in broken sparkling strokes'] },
  ja: { mask: ['マスク', 'マスキング液: ドラッグで線、押して点。そこには色が付かず、完成時にはがれて白い紙が出る。もう一度押すと消える。乾いた所に。Shiftを押しながらで直線'], spatter: ['飛ばし', 'スパッタリング: 選んだ絵の具(または水)を歯ブラシで弾くように点々と散らす'], blot: ['吸い取り', 'ティッシュ: 丸めたティッシュで濡れた絵の具を押さえ、雲のようなまだらに吸い取る'], grad: ['グラデ', 'グラデーション: その部分全体を塗る。ドラッグの始点が濃く終点に向かって薄く (押すだけで均一)'], dry: ['ドライ', 'ドライブラシ: 水気の少ない筆でこすると紙の凹凸にだけ色が付き、かすれた跡が残る'] },
  zh: { mask: ['留白液', '留白液: 拖动画线, 点按画点。那里不沾颜料, 完成时揭掉露出白纸。再点一下擦掉。涂在干处。按住 Shift 拖动画直线'], spatter: ['喷溅', '喷溅: 像用牙刷弹一样把选中的颜料(或清水)点点洒在这块'], blot: ['纸巾', '纸巾按压: 用揉皱的纸巾按湿颜料, 吸出云朵般的斑驳'], grad: ['渐变', '渐变平涂: 涂满这一块, 拖动起点浓、终点淡 (只点按则均匀)'], dry: ['干笔', '干笔: 用几乎干的笔拖过, 颜料只挂在纸纹上, 留下飞白'] },
  'zh-TW': { mask: ['留白膠', '留白膠: 拖曳畫線, 點按畫點。那裡不沾顏料, 完成時揭掉露出白紙。再點一下擦掉。塗在乾處。按住 Shift 拖曳畫直線'], spatter: ['噴濺', '噴濺: 像用牙刷彈一樣把選中的顏料(或清水)點點灑在這塊'], blot: ['紙巾', '紙巾按壓: 用揉皺的紙巾按濕顏料, 吸出雲朵般的斑駁'], grad: ['漸層', '漸層平塗: 塗滿這一塊, 拖曳起點濃、終點淡 (只點按則均勻)'], dry: ['乾筆', '乾筆: 用幾乎乾的筆拖過, 顏料只掛在紙紋上, 留下飛白'] },
  de: { mask: ['Maske', 'Maskierflüssigkeit: ziehen für eine Linie, drücken für einen Punkt. Farbe bleibt fern; beim Fertigstellen abgezogen, weißes Papier bleibt. Nochmal drücken entfernt sie. Auf trockenes Papier. Mit Umschalt eine gerade Linie.'], spatter: ['Spritzer', 'Spritzen: die gewählte Farbe (oder klares Wasser) wie mit der Zahnbürste in Tupfen über den Teil'], blot: ['Tuch', 'Tupfen: zerknülltes Tuch auf nasse Farbe drücken, nimmt sie wolkig gefleckt auf'], grad: ['Verlauf', 'Verlauf: malt den ganzen Teil, kräftig am Anfang des Ziehens, zum Ende hin heller (nur drücken: gleichmäßig)'], dry: ['Trocken', 'Trockener Pinsel: die Farbe greift nur auf der Papierstruktur, gebrochene, glitzernde Striche'] },
  fr: { mask: ['Masque', 'Drawing gum : glisser pour une ligne, cliquer pour un point. La peinture n\'y prend pas ; il s\'enlève à la fin, laissant le papier blanc. Recliquer pour l\'ôter. Sur papier sec. Maj pour une ligne droite.'], spatter: ['Gouttes', 'Projection : la peinture choisie (ou l\'eau claire) en gouttelettes sur la partie, comme d\'une brosse à dents'], blot: ['Mouchoir', 'Mouchoir : presser un mouchoir froissé sur la peinture humide, qui s\'en va en marbrure nuageuse'], grad: ['Dégradé', 'Lavis dégradé : peint toute la partie, fort au début du glissé et plus pâle vers la fin (un clic : uni)'], dry: ['Sec', 'Pinceau sec : la peinture n\'accroche que le grain du papier, en traits cassés et scintillants'] },
  es: { mask: ['Máscara', 'Líquido de enmascarar: arrastra para una línea, pulsa para un punto. La pintura no lo moja; se quita al terminar y deja papel blanco. Pulsa otra vez para quitarlo. Sobre papel seco. Con Mayús, una línea recta.'], spatter: ['Salpicar', 'Salpicado: la pintura elegida (o agua limpia) en gotitas sobre la parte, como con un cepillo de dientes'], blot: ['Pañuelo', 'Pañuelo: presiona un pañuelo arrugado sobre la pintura húmeda y la levanta en manchas como nubes'], grad: ['Degradé', 'Aguada degradada: pinta toda la parte, intensa donde empieza el arrastre y más pálida hacia el final (solo pulsar: uniforme)'], dry: ['Seco', 'Pincel seco: la pintura solo se agarra al grano del papel, en trazos rotos y brillantes'] },
  pt: { mask: ['Máscara', 'Líquido de máscara: arraste para uma linha, clique para um ponto. A tinta não pega; sai ao terminar e deixa o papel branco. Clique de novo para tirar. Em papel seco. Com Shift, uma linha reta.'], spatter: ['Respingo', 'Respingo: a tinta escolhida (ou água limpa) em pingos sobre a parte, como com uma escova de dentes'], blot: ['Lenço', 'Lenço: pressione um lenço amassado na tinta molhada e ela sai em manchas como nuvens'], grad: ['Degradê', 'Aguada em degradê: pinta a parte toda, forte onde o arraste começa e mais clara no fim (só clicar: uniforme)'], dry: ['Seco', 'Pincel seco: a tinta só pega no grão do papel, em traços quebrados e brilhantes'] },
  ru: { mask: ['Маска', 'Маскирующая жидкость: проведите — линия, нажмите — точка. Краска её не берёт; снимается при завершении, остаётся белая бумага. Нажмите ещё раз, чтобы стереть. На сухую бумагу. С Shift — прямая линия.'], spatter: ['Брызги', 'Брызги: выбранная краска (или чистая вода) точками по части, как с зубной щётки'], blot: ['Салфетка', 'Салфетка: прижмите мятую салфетку к мокрой краске — она снимется облачными пятнами'], grad: ['Градиент', 'Растяжка: закрашивает всю часть, густо в начале движения и светлее к концу (просто нажать — ровно)'], dry: ['Сухая', 'Сухая кисть: краска цепляется только за зерно бумаги, рваные искрящиеся штрихи'] },
};
for (const [l, v] of Object.entries(FIVE)) for (const [k, [name, tip]] of Object.entries(v)) { MASTERS[l]['ms.tool.' + k] = name; MASTERS[l]['ms.tip.' + k] = tip; }

// 12-17: the tools in three groups, the range, zoom, the lines' end and the parts with a low sync
const DESK_KEYS = ['ms.headPaint', 'ms.headFx', 'ms.headMask', 'ms.range', 'ms.rangeTip', 'ms.rangeWhole', 'ms.rangeAll', 'ms.zoomTip', 'ms.low', 'ms.lowNone', 'ms.lowTip', 'ms.lowWin', 'ms.lowBare', 'ms.keys'];
const DESK = {
  ko: ['물감 칠하기', '칠한 물감에 효과', '칠 막기', '범위', '한 번에 칠하거나 효과를 주는 크기 ([ ] 키로도 조절)', '칸 전체', '그림 전체', '확대: 휠 또는 + - 키 · 이동: 오른쪽 버튼으로 끌기 · 원래 크기: 0', '싱크율 낮은 칸 {n}개', '싱크율 낮은 칸 없음', '칠했지만 원화와 색이 많이 다른 칸을 그림에 표시 (L)', '이 칸들을 다시 칠하면 싱크율이 가장 많이 오릅니다', '안 칠함', '화살표: 기울이기 · 휠: 확대 · [ ]: 범위 · O: 원화 보기 · L: 낮은 칸 · 숫자: 물감 · W: 맑은 물 · H: 배합 힌트 · Ctrl+Z: 되돌리기'],
  en: ['Lay paint', 'Effects on paint', 'Keep paint off', 'Range', 'How much is painted or changed at once (also the [ ] keys)', 'whole part', 'whole sheet', 'Zoom: wheel or + - · Move: drag with the right button · Full size: 0', 'Show {n} low-sync parts', 'No low-sync parts', 'Marks the painted parts whose colour is far from the original (L)', 'Repainting these parts raises your sync the most', 'bare', 'Arrows: tilt · wheel: zoom · [ ]: range · O: original · L: low parts · numbers: paint · W: clear water · H: mix hint · Ctrl+Z: undo'],
  ja: ['絵の具を塗る', '塗った絵の具に効果', '色をよける', '範囲', '一度に塗る・効果をかける大きさ ([ ] キーでも調整)', '区画全体', '絵全体', '拡大: ホイールか + - キー · 移動: 右ボタンでドラッグ · 元の大きさ: 0', 'シンクロ率の低い区画 {n}', '低い区画はありません', '塗ったのに原画と色が大きく違う区画を絵に表示 (L)', 'この区画を塗り直すとシンクロ率が一番上がります', '未塗装', '矢印: 傾ける · ホイール: 拡大 · [ ]: 範囲 · O: 原画 · L: 低い区画 · 数字: 絵の具 · W: 水 · H: 配合ヒント · Ctrl+Z: 元に戻す'],
  zh: ['上颜料', '给颜料加效果', '挡住颜料', '范围', '一次上色或加效果的大小 (也可用 [ ] 键)', '整块', '整幅', '放大: 滚轮或 + - 键 · 移动: 按住右键拖动 · 原大小: 0', '显示同步率低的 {n} 块', '没有同步率低的块', '在画上标出已上色但颜色与原画相差很大的块 (L)', '重新画这些块, 同步率提升最多', '未上色', '方向键: 倾斜 · 滚轮: 放大 · [ ]: 范围 · O: 原画 · L: 低的块 · 数字: 颜料 · W: 清水 · H: 调色提示 · Ctrl+Z: 撤销'],
  'zh-TW': ['上顏料', '給顏料加效果', '擋住顏料', '範圍', '一次上色或加效果的大小 (也可用 [ ] 鍵)', '整塊', '整幅', '放大: 滾輪或 + - 鍵 · 移動: 按住右鍵拖曳 · 原大小: 0', '顯示同步率低的 {n} 塊', '沒有同步率低的塊', '在畫上標出已上色但顏色與原畫相差很大的塊 (L)', '重新畫這些塊, 同步率提升最多', '未上色', '方向鍵: 傾斜 · 滾輪: 放大 · [ ]: 範圍 · O: 原畫 · L: 低的塊 · 數字: 顏料 · W: 清水 · H: 調色提示 · Ctrl+Z: 復原'],
  de: ['Farbe auftragen', 'Effekte', 'Abdecken', 'Größe', 'Wie viel auf einmal bemalt oder verändert wird (auch Tasten [ ])', 'ganzer Teil', 'ganzes Blatt', 'Zoom: Mausrad oder + - · Bewegen: mit rechter Taste ziehen · Volle Größe: 0', '{n} schwache Teile zeigen', 'Keine schwachen Teile', 'Markiert bemalte Teile, deren Farbe weit vom Original abweicht (L)', 'Diese Teile neu zu malen bringt am meisten', 'leer', 'Pfeile: kippen · Mausrad: Zoom · [ ]: Größe · O: Original · L: schwache Teile · Zahlen: Farbe · W: klares Wasser · H: Mischtipp · Strg+Z: zurück'],
  fr: ['Poser la peinture', 'Effets', 'Protéger', 'Taille', 'Surface peinte ou modifiée en une fois (aussi touches [ ])', 'toute la partie', 'toute la feuille', 'Zoom : molette ou + - · Déplacer : glisser avec le bouton droit · Taille normale : 0', 'Voir {n} parties faibles', 'Aucune partie faible', 'Marque les parties peintes dont la couleur est loin de l’original (L)', 'Repeindre ces parties fait le plus monter la synchro', 'vide', 'Flèches : incliner · molette : zoom · [ ] : taille · O : original · L : parties faibles · chiffres : peinture · W : eau claire · H : astuce · Ctrl+Z : annuler'],
  es: ['Poner pintura', 'Efectos', 'Proteger', 'Tamaño', 'Cuánto se pinta o cambia de una vez (también teclas [ ])', 'toda la parte', 'toda la hoja', 'Zoom: rueda o + - · Mover: arrastra con el botón derecho · Tamaño normal: 0', 'Ver {n} partes flojas', 'Ninguna parte floja', 'Marca las partes pintadas cuyo color está lejos del original (L)', 'Repintar estas partes es lo que más sube la sincronía', 'sin pintar', 'Flechas: inclinar · rueda: zoom · [ ]: tamaño · O: original · L: partes flojas · números: pintura · W: agua limpia · H: pista · Ctrl+Z: deshacer'],
  pt: ['Pôr tinta', 'Efeitos', 'Proteger', 'Tamanho', 'Quanto é pintado ou alterado de uma vez (também teclas [ ])', 'a parte toda', 'a folha toda', 'Zoom: roda ou + - · Mover: arraste com o botão direito · Tamanho normal: 0', 'Ver {n} partes fracas', 'Nenhuma parte fraca', 'Marca as partes pintadas cuja cor está longe do original (L)', 'Repintar estas partes é o que mais aumenta a sincronia', 'sem tinta', 'Setas: inclinar · roda: zoom · [ ]: tamanho · O: original · L: partes fracas · números: tinta · W: água limpa · H: dica · Ctrl+Z: desfazer'],
  ru: ['Наносить краску', 'Эффекты', 'Защита', 'Размер', 'Сколько закрашивается или меняется за раз (также клавиши [ ])', 'вся часть', 'весь лист', 'Масштаб: колесо или + - · Сдвиг: тащите правой кнопкой · Обычный размер: 0', 'Слабые части: {n}', 'Слабых частей нет', 'Отмечает закрашенные части, чей цвет далёк от оригинала (L)', 'Если перекрасить эти части, синхронность вырастет больше всего', 'пусто', 'Стрелки: наклон · колесо: масштаб · [ ]: размер · O: оригинал · L: слабые части · цифры: краска · W: чистая вода · H: подсказка · Ctrl+Z: отменить'],
};
for (const [l, v] of Object.entries(DESK)) DESK_KEYS.forEach((k, j) => { MASTERS[l][k] = v[j]; });
