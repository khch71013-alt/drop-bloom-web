// UI strings: Korean, English, Japanese here, seven more in i18n.extra.js (zh, zh-TW, de, fr, es,
// pt, ru — added 10-31 after the Steam market analysis). Static markup carries data-i18n /
// data-i18n-title keys; code calls t(key, vars). The language comes from ?lang=, then the saved
// choice, then the system language; changing it re-applies the static strings and the open
// screens redraw their own. Missing keys fall back to English, then Korean.
import { EXTRA } from './i18n.extra.js';
import { PUZZLE } from './i18n.puzzle.js';
import { MASTERS } from './i18n.masters.js';
import { MUSEUM } from './i18n.museum.js';
import { WEB } from './i18n.web.js';
const DICT = {
  ko: {
    'gallery.tabWorks': '작품', 'gallery.tabBook': '도감', 'book.intro': '서명한 작품이 선화마다 한 장씩 꽂힙니다. 보상은 없습니다. 그저 기록입니다. 칸을 누르면 그 선화로 새 종이를 꺼냅니다.', 'book.count': '서명 {n} / {total}', 'try.title': '해 보기', 'try.intro': '해도 되고 안 해도 됩니다. 어쩌다 그렇게 그린 날 표시가 됩니다.', 'try.water': '색 위에 물만 떨어뜨려 꽃 피우기', 'try.ink': '한지에 먹으로만', 'try.two': '두 가지 색으로만', 'try.three': '방울 세 개 안에 완성', 'try.big': '길게 눌러 아주 큰 방울', 'try.wet': '종이를 먼저 적시고 시작', 'try.cream': '크림색 종이 위에', 'try.dryer': '헤어드라이어로 말리기', 'try.five': '다섯 가지 색 이상', 'try.blank': '선화 없이 빈 종이에', 'try.mine': '내 그림을 가져와서',
    'paper.cream': '크림색 종이', 'paper.hanji': '한지', 'paper.confirm': '종이를 바꾸면 지금 그린 물감이 지워집니다. 계속할까요?', 'pigment.ink': '먹',
    'sound.settings': '소리별 음량', 'sound.settingsHint': '소리마다 크기를 정합니다. 슬라이더를 놓으면 그 소리를 들려줍니다. 전체 음량은 오른쪽 아래 슬라이더입니다.', 'sound.reset': '기본값으로', 'sound.close': '닫기', 'sfx.group.paint': '물감', 'sfx.group.props': '팔레트·접시', 'sfx.group.desk': '책상', 'sfx.drop': '물감 방울', 'sfx.water': '물방울', 'sfx.fill': '길게 눌러 채우기', 'sfx.tin': '팔레트 통 두드림', 'sfx.jar': '물병', 'sfx.tick': '접시·방울 크기 틱', 'sfx.dryer': '헤어드라이어', 'sfx.brush': '종이 적시기', 'sfx.paper': '종이', 'sfx.tape': '테이프', 'sfx.undo': '되돌리기',
    'btn.import': '내 그림 가져오기', 'btn.sign': '완성 · 서명', 'sign.title': '서명', 'sign.hint': '마우스로 서명을 그리세요. 작품 오른쪽 아래에 들어가고, 다음 작품에도 그대로 쓰입니다. 서명하면 종이를 말리고, 갤러리에 저장하고, PNG를 내보냅니다.', 'sign.placeholder': '또는 이름을 적고', 'sign.type': '이름으로 쓰기', 'sign.clear': '지우기', 'sign.cancel': '취소', 'sign.apply': '서명하고 완성', 'done.drying': '말리는 중…', 'done.toast': '완성! 갤러리에 저장하고 PNG를 사진 › Drop Bloom 폴더에 내보냈습니다.', 'gallery.done': '완성', 'title.autosave': '마지막 작업', 'import.step1': '"프롬프트 복사"를 누른다.', 'import.step2': 'AI 이미지 생성기에 붙여 넣고 [주제]만 바꾼다.', 'import.step3': '결과 이미지를 복사한 뒤 이 창에서 Ctrl+V, 또는 파일로 연다.', 'import.step4': '미리보기에서 선 감도를 맞추고 "이 선화 쓰기"를 누른다.', 'import.open': '열기:',
    'app.name': '물감 한 방울', 'title.tagline': '붓은 없습니다. 한 방울이면 종이가 그립니다.', 'title.start': '새 종이로 시작', 'title.continue': '이어 그리기', 'title.gallery': '갤러리', 'title.guide': '처음 안내', 'title.quit': '나가기', 'btn.home': '처음 화면',
    'sound.label': '소리', 'sound.mute': '소리 끄기', 'sound.unmute': '소리 켜기',
    'app.title': '수채화 — 물감 한 방울',
    'loading.preparing': '종이를 준비하는 중…', 'loading.bench': '이 PC의 속도를 재는 중…', 'loading.verify': '종이 크기를 확인하는 중…',
    'loading.tierPick': '종이 크기: {tier} · 확인 중…', 'loading.tierDown': '종이 크기: {tier}로 낮춤…',
    'tier.low': '작게 512×384', 'tier.mid': '보통 768×576', 'tier.high': '크게 1024×768', 'tier.auto': '크기: 자동',
    'tier.title': '종이 크기(성능)', 'tier.confirm': '종이 크기를 바꾸면 지금 그림은 사라집니다. 계속할까요?', 'tier.urlFixed': 'URL로 고정: {tier}', 'tier.now': '지금: {tier}', 'tier.autoSuffix': ' (자동)',
    'status.slow': '프레임이 낮아 다음 실행부터 {tier}', 'status.paper': '종이',
    'stage.dry': '마름', 'stage.damp': '거의 마름', 'stage.moist': '촉촉함', 'stage.satin': '젖음', 'stage.shiny': '많이 젖음', 'stage.soaked': '흥건함',
    'palette.label': '색 · 마지막은 물만 (W)', 'palette.water': '물만', 'pad.label': '가로: 물 → 많게 · 세로: 색소 ↑ 진하게',
    'preset.thin': '묽게', 'preset.normal': '보통', 'preset.thick': '진하게', 'drop.label': '방울', 'drop.small': '소', 'drop.medium': '중', 'drop.large': '대',
    'line.title': '선화 (안내선일 뿐, 물감은 선을 넘어 번집니다)', 'line.none': '선화 없음', 'line.imported': '내 그림', 'line.import': '내 그림 가져오기…',
    'paper.title': '종이', 'paper.hotPress': '세목', 'paper.coldPress': '중목', 'paper.rough': '황목',
    'btn.newPaper': '새 종이', 'btn.wetPaper': '종이 적시기', 'btn.wetPaper.title': '종이 전체를 적신다 (웨트 온 웨트: 더 넓고 불규칙하게 번짐)',
    'btn.dryer': '헤어드라이어', 'btn.dryer.title': '누르고 있는 동안 말림 (D)', 'btn.undo': '되돌리기', 'btn.undo.title': '마지막 투하 취소 (Ctrl+Z)', 'btn.clear': '비우기', 'btn.clear.title': '종이 비우기',
    'btn.save': '저장', 'btn.save.title': '이 작품을 갤러리에 저장 (Ctrl+S)', 'btn.saved': '저장됨', 'btn.saveFail': '저장 실패', 'btn.gallery': '갤러리', 'btn.gallery.title': '저장한 작품',
    'btn.export': '내보내기', 'btn.export.title': 'PNG로 내보내기', 'btn.guide': '안내', 'btn.guide.title': '처음 안내 다시 보기', 'btn.info': '정보', 'btn.info.title': '버전·오픈소스 고지·개인정보',
    'lang.title': '언어 / Language',
    'import.title': '내 그림 가져오기', 'import.intro': '원하는 그림의 검은 선화 이미지(PNG/JPG)를 올리면 도화지 위에 올라갑니다. 선화는 안내선일 뿐이라 물감은 선을 넘어 번집니다. 이미지는 이 PC 밖으로 나가지 않습니다. 가져온 그림의 저작권·초상권 책임은 사용자에게 있습니다.',
    'import.prompt': '프롬프트 복사', 'import.copied': '복사됨', 'import.promptHint': 'AI 이미지 생성기에 붙여 넣고 [주제]만 채우세요.', 'import.pasteHint': '또는 이미지를 복사한 뒤 Ctrl+V',
    'import.sens': '선 감도', 'import.thick': '선 굵게 (가는 선을 최소 굵기로)', 'import.cancel': '취소', 'import.apply': '이 선화 쓰기', 'import.clipboard': '클립보드',
    'import.promptText': '[주제]의 수채화 컬러링용 선화. 흰 배경에 검은색 선만, 음영·회색·채색 없음.\n선은 균일한 굵기, 작고 복잡한 영역 없이 큰 면 위주. 가로 4:3, 고해상도.',
    'gallery.title': '갤러리', 'gallery.intro': '작품은 이 PC에만 저장됩니다. 열면 저장했을 때 그대로(젖은 상태까지) 돌아옵니다.', 'gallery.close': '닫기', 'gallery.empty': '아직 저장한 작품이 없습니다. 그림을 그리고 "저장"을 누르세요.',
    'gallery.open': '열기', 'gallery.delete': '삭제', 'gallery.deleteConfirm': '"{title}"을(를) 지울까요?', 'gallery.count': '{n}점', 'gallery.drops': '{n}방울', 'gallery.lineart': '선화', 'gallery.imported': '내 그림', 'gallery.blank': '빈 종이',
    'export.title': '내보내기', 'export.intro': 'PNG 2048×1536. 종이는 화면 해상도로 부드럽게 키우고 선화는 원본 해상도로 얹습니다.', 'export.withLineArt': '선화 포함', 'export.png': 'PNG 저장', 'export.copy': '클립보드 복사',
    'export.making': '만드는 중…', 'export.pngDone': 'PNG를 저장했습니다: 사진 › Drop Bloom 폴더', 'export.copyDone': '클립보드에 복사했습니다.', 'export.fail': '내보내기 실패', 'export.copyFail': '복사 실패 (창이 활성 상태여야 합니다)', 'export.close': '닫기', 'export.file': '수채화',
    'coach.skip': '건너뛰기', 'coach.finish': '끝내기', 'coach.close': '안내 끝내기',
    'ob.tap': '종이 아무 데나 톡 눌러 보세요. 물감 한 방울이 스스로 번집니다.', 'ob.second': '다른 색을 고르고 그 옆에 떨어뜨려 보세요. 두 색이 만나며 섞입니다.',
    'ob.water': '마지막 하얀 동그라미(물만, W)를 고르고 색 위에 물을 떨어뜨려 보세요. 꽃처럼 피어납니다.', 'ob.dryer': '헤어드라이어를 누르고 있으면(D) 빨리 마릅니다. 마른 뒤의 결을 보세요.',
    'ob.lineart': '이제 선화 위에 그려 봅니다. 점선 동그라미는 떨어뜨려 보면 좋은 자리예요. 선은 물감을 막지 않습니다.',
    'demo.title': '데모 버전', 'demo.body': '이 기능은 본편에서 쓸 수 있습니다. 데모에서는 선화 3장과 빈 종이로 시뮬레이션 전체를 제한 없이 그릴 수 있습니다.', 'demo.store': 'Steam에서 본편 보기', 'demo.close': '닫기', 'demo.badge': '데모',
    'info.title': '정보', 'info.version': '버전', 'info.privacy': '개인정보: 작품·설정·로그는 모두 이 PC에만 저장되며 서버로 보내지 않습니다.', 'info.licenses': '오픈소스 고지', 'info.policy': '개인정보 처리방침', 'info.close': '닫기',
    'fatal.titleWeb': '이 브라우저에서는 실행할 수 없습니다', 'fatal.hintWeb': 'PC의 Chrome이나 Edge 최신 버전에서 열어 주세요. 그래픽 칩(WebGPU)으로 물감을 계산합니다. 휴대폰은 가로 화면에서 기기에 따라 됩니다.', 'fatal.title': '이 PC에서는 실행할 수 없습니다', 'fatal.noWebGPU': '이 PC의 브라우저 엔진이 WebGPU를 지원하지 않습니다.', 'fatal.noAdapter': 'WebGPU를 지원하는 그래픽 장치를 찾지 못했습니다.', 'fatal.hint': '그래픽 드라이버를 최신으로 업데이트하고 다시 실행해 보세요. Windows 10 64비트 이상과 DirectX 12를 지원하는 GPU가 필요합니다.',
  },
  en: {
    'gallery.tabWorks': 'Works', 'gallery.tabBook': 'Book', 'book.intro': 'Every signed work takes its page here, one per line drawing. No rewards. Just a record. Press a page to start a new sheet with that drawing.', 'book.count': 'Signed {n} / {total}', 'try.title': 'Things to try', 'try.intro': 'Entirely optional. They tick themselves on the day you happen to paint that way.', 'try.water': 'Let water bloom on a colour', 'try.ink': 'Only ink on hanji', 'try.two': 'Just two colours', 'try.three': 'Finish within three drops', 'try.big': 'Hold for one huge drop', 'try.wet': 'Wet the sheet before starting', 'try.cream': 'On cream paper', 'try.dryer': 'Dry it with the hair dryer', 'try.five': 'Five colours or more', 'try.blank': 'On a blank sheet, no line art', 'try.mine': 'With a drawing of your own',
    'paper.cream': 'Cream paper', 'paper.hanji': 'Hanji (rice paper)', 'paper.confirm': 'Changing the paper clears what you have painted. Continue?', 'pigment.ink': 'Sumi ink',
    'sound.settings': 'Sound levels', 'sound.settingsHint': 'Set each sound on its own. Releasing a slider plays that sound. The master volume is the slider at the bottom right.', 'sound.reset': 'Reset', 'sound.close': 'Close', 'sfx.group.paint': 'Paint', 'sfx.group.props': 'Tin and dish', 'sfx.group.desk': 'Desk', 'sfx.drop': 'Paint drop', 'sfx.water': 'Water drop', 'sfx.fill': 'Held drop filling', 'sfx.tin': 'Tin tap', 'sfx.jar': 'Water jar', 'sfx.tick': 'Dish and size ticks', 'sfx.dryer': 'Hair dryer', 'sfx.brush': 'Wetting the sheet', 'sfx.paper': 'Paper', 'sfx.tape': 'Tape', 'sfx.undo': 'Undo',
    'btn.import': 'Import my drawing', 'btn.sign': 'Finish · sign', 'sign.title': 'Signature', 'sign.hint': 'Draw your signature with the mouse. It goes in the bottom-right corner of the work and is kept for the next one. Signing dries the sheet, saves it to the gallery and exports the PNG.', 'sign.placeholder': 'or type a name', 'sign.type': 'Use the name', 'sign.clear': 'Clear', 'sign.cancel': 'Cancel', 'sign.apply': 'Sign and finish', 'done.drying': 'Drying…', 'done.toast': 'Done! Saved to the gallery and exported to Pictures › Drop Bloom.', 'gallery.done': 'Done', 'title.autosave': 'Last session', 'import.step1': 'Press "Copy prompt".', 'import.step2': 'Paste it into an AI image generator and change only [subject].', 'import.step3': 'Copy the result and press Ctrl+V here, or open the file.', 'import.step4': 'Set the line sensitivity in the preview and press "Use this drawing".', 'import.open': 'Open:',
    'app.name': 'Drop Bloom', 'title.tagline': 'No brush. One drop, and the paper paints.', 'title.start': 'Start a new sheet', 'title.continue': 'Continue', 'title.gallery': 'Gallery', 'title.guide': 'First-time guide', 'title.quit': 'Quit', 'btn.home': 'Title screen',
    'sound.label': 'Sound', 'sound.mute': 'Mute', 'sound.unmute': 'Unmute',
    'app.title': 'Drop Bloom — Watercolor',
    'loading.preparing': 'Preparing the paper…', 'loading.bench': 'Measuring this PC…', 'loading.verify': 'Checking the sheet size…',
    'loading.tierPick': 'Sheet size: {tier} · checking…', 'loading.tierDown': 'Sheet size lowered to {tier}…',
    'tier.low': 'Small 512×384', 'tier.mid': 'Medium 768×576', 'tier.high': 'Large 1024×768', 'tier.auto': 'Size: auto',
    'tier.title': 'Sheet size (performance)', 'tier.confirm': 'Changing the sheet size clears the current painting. Continue?', 'tier.urlFixed': 'Fixed by URL: {tier}', 'tier.now': 'Now: {tier}', 'tier.autoSuffix': ' (auto)',
    'status.slow': 'Low frame rate: {tier} from the next launch', 'status.paper': 'Paper',
    'stage.dry': 'dry', 'stage.damp': 'damp', 'stage.moist': 'moist', 'stage.satin': 'wet', 'stage.shiny': 'very wet', 'stage.soaked': 'soaked',
    'palette.label': 'Colour · last one is clean water (W)', 'palette.water': 'Water only', 'pad.label': 'Across: more water · Up: more pigment',
    'preset.thin': 'Thin', 'preset.normal': 'Normal', 'preset.thick': 'Strong', 'drop.label': 'Drop', 'drop.small': 'S', 'drop.medium': 'M', 'drop.large': 'L',
    'line.title': 'Line art (a guide only; paint spreads across the lines)', 'line.none': 'No line art', 'line.imported': 'My drawing', 'line.import': 'Import my drawing…',
    'paper.title': 'Paper', 'paper.hotPress': 'Hot press', 'paper.coldPress': 'Cold press', 'paper.rough': 'Rough',
    'btn.newPaper': 'New sheet', 'btn.wetPaper': 'Wet the sheet', 'btn.wetPaper.title': 'Wet the whole sheet (wet-in-wet: wider, more uneven blooms)',
    'btn.dryer': 'Hair dryer', 'btn.dryer.title': 'Dries while held (D)', 'btn.undo': 'Undo', 'btn.undo.title': 'Undo the last drop (Ctrl+Z)', 'btn.clear': 'Clear', 'btn.clear.title': 'Clear the sheet',
    'btn.save': 'Save', 'btn.save.title': 'Save to the gallery (Ctrl+S)', 'btn.saved': 'Saved', 'btn.saveFail': 'Save failed', 'btn.gallery': 'Gallery', 'btn.gallery.title': 'Saved works',
    'btn.export': 'Export', 'btn.export.title': 'Export as PNG', 'btn.guide': 'Guide', 'btn.guide.title': 'Show the first-run guide again', 'btn.info': 'About', 'btn.info.title': 'Version · open-source notices · privacy',
    'lang.title': 'Language',
    'import.title': 'Import my drawing', 'import.intro': 'Bring a black line drawing (PNG/JPG) and it sits on the paper as a guide. Paint still spreads across the lines. The image never leaves this PC. You are responsible for the rights to images you import.',
    'import.prompt': 'Copy prompt', 'import.copied': 'Copied', 'import.promptHint': 'Paste into an AI image generator and fill in [subject].', 'import.pasteHint': 'or copy an image and press Ctrl+V',
    'import.sens': 'Line sensitivity', 'import.thick': 'Thicken lines (to the minimum width)', 'import.cancel': 'Cancel', 'import.apply': 'Use this drawing', 'import.clipboard': 'clipboard',
    'import.promptText': 'Black-and-white line art of [subject] for watercolour colouring. Black lines only on a white background, no shading, no grey, no colour.\nUniform line weight, large simple areas, no small intricate regions. Landscape 4:3, high resolution.',
    'gallery.title': 'Gallery', 'gallery.intro': 'Works are stored on this PC only. Opening one brings it back exactly as saved, wet paint included.', 'gallery.close': 'Close', 'gallery.empty': 'Nothing saved yet. Paint something and press "Save".',
    'gallery.open': 'Open', 'gallery.delete': 'Delete', 'gallery.deleteConfirm': 'Delete "{title}"?', 'gallery.count': '{n} works', 'gallery.drops': '{n} drops', 'gallery.lineart': 'line art', 'gallery.imported': 'my drawing', 'gallery.blank': 'blank sheet',
    'export.title': 'Export', 'export.intro': 'PNG 2048×1536. The paper is upscaled smoothly; the line art is drawn at its own resolution.', 'export.withLineArt': 'Include line art', 'export.png': 'Save PNG', 'export.copy': 'Copy to clipboard',
    'export.making': 'Rendering…', 'export.pngDone': 'PNG saved to Pictures › Drop Bloom', 'export.copyDone': 'Copied to the clipboard.', 'export.fail': 'Export failed', 'export.copyFail': 'Copy failed (the window must be focused)', 'export.close': 'Close', 'export.file': 'watercolor',
    'coach.skip': 'Skip', 'coach.finish': 'Finish', 'coach.close': 'End the guide',
    'ob.tap': 'Tap anywhere on the paper. One drop of paint spreads on its own.', 'ob.second': 'Pick another colour and drop it next to the first. The two meet and mix.',
    'ob.water': 'Pick the last white circle (water only, W) and drop water onto the colour. It blooms like a flower.', 'ob.dryer': 'Hold the hair dryer (D) to dry it fast. Look at the texture once dry.',
    'ob.lineart': 'Now paint over line art. The dashed circles are good places to drop. Lines never block the paint.',
    'demo.title': 'Demo version', 'demo.body': 'This feature is in the full game. The demo has three line drawings and a blank sheet with the whole simulation, no limits.', 'demo.store': 'See the full game on Steam', 'demo.close': 'Close', 'demo.badge': 'DEMO',
    'info.title': 'About', 'info.version': 'Version', 'info.privacy': 'Privacy: works, settings and logs stay on this PC and are never sent to a server.', 'info.licenses': 'Open-source notices', 'info.policy': 'Privacy policy', 'info.close': 'Close',
    'fatal.titleWeb': 'This browser cannot run the game', 'fatal.hintWeb': 'Open it in a recent Chrome or Edge on a computer. The paint is simulated on the graphics chip (WebGPU). On phones it depends on the device; turn the phone sideways.', 'fatal.title': 'This PC cannot run the game', 'fatal.noWebGPU': 'The browser engine on this PC has no WebGPU support.', 'fatal.noAdapter': 'No graphics device with WebGPU support was found.', 'fatal.hint': 'Update the graphics driver and try again. Windows 10 64-bit or later and a DirectX 12 capable GPU are required.',
  },
  ja: {
    'gallery.tabWorks': '作品', 'gallery.tabBook': '図鑑', 'book.intro': 'サインした作品が線画ごとに一枚ずつ収まります。ご褒美はありません。ただの記録です。押すとその線画で新しい紙を出します。', 'book.count': 'サイン {n} / {total}', 'try.title': 'やってみる', 'try.intro': 'やってもやらなくても構いません。たまたまそう描いた日に印がつきます。', 'try.water': '色の上に水を落として咲かせる', 'try.ink': '韓紙に墨だけで', 'try.two': '二色だけで', 'try.three': '三滴以内で完成', 'try.big': '長押しでとても大きなしずく', 'try.wet': '先に紙を湿らせて始める', 'try.cream': 'クリーム紙の上に', 'try.dryer': 'ドライヤーで乾かす', 'try.five': '五色以上', 'try.blank': '線画なしの白紙に', 'try.mine': '自分の絵を読み込んで',
    'paper.cream': 'クリーム紙', 'paper.hanji': '韓紙（和紙風）', 'paper.confirm': '紙を変えると今の絵が消えます。続けますか？', 'pigment.ink': '墨',
    'sound.settings': '音ごとの音量', 'sound.settingsHint': '音ごとに大きさを決めます。スライダーを離すとその音が鳴ります。全体の音量は右下のスライダーです。', 'sound.reset': '初期値に戻す', 'sound.close': '閉じる', 'sfx.group.paint': '絵の具', 'sfx.group.props': 'パレット・皿', 'sfx.group.desk': '机', 'sfx.drop': '絵の具のしずく', 'sfx.water': '水のしずく', 'sfx.fill': '長押しでためる', 'sfx.tin': 'パレット缶を叩く', 'sfx.jar': '水差し', 'sfx.tick': '皿・大きさの音', 'sfx.dryer': 'ドライヤー', 'sfx.brush': '紙を湿らす', 'sfx.paper': '紙', 'sfx.tape': 'テープ', 'sfx.undo': '元に戻す',
    'btn.import': '自分の絵を読み込む', 'btn.sign': '完成 · サイン', 'sign.title': 'サイン', 'sign.hint': 'マウスでサインを書いてください。作品の右下に入り、次の作品にも使われます。サインすると紙を乾かし、ギャラリーに保存し、PNGを書き出します。', 'sign.placeholder': 'または名前を入力', 'sign.type': '名前で書く', 'sign.clear': '消す', 'sign.cancel': 'キャンセル', 'sign.apply': 'サインして完成', 'done.drying': '乾かしています…', 'done.toast': '完成！ギャラリーに保存し、PNGをピクチャ › Drop Bloom に書き出しました。', 'gallery.done': '完成', 'title.autosave': '前回の続き', 'import.step1': '「プロンプトをコピー」を押す。', 'import.step2': 'AI画像生成に貼り付け、[主題]だけ変える。', 'import.step3': '結果の画像をコピーしてこの画面で Ctrl+V、またはファイルを開く。', 'import.step4': 'プレビューで線の感度を合わせ「この線画を使う」を押す。', 'import.open': '開く:',
    'app.name': 'ひとしずく', 'title.tagline': '筆はいりません。ひとしずくで、紙が描きます。', 'title.start': '新しい紙で始める', 'title.continue': '続きを描く', 'title.gallery': 'ギャラリー', 'title.guide': '最初の案内', 'title.quit': '終了', 'btn.home': 'タイトルへ',
    'sound.label': '音', 'sound.mute': '音を消す', 'sound.unmute': '音を出す',
    'app.title': '水彩 — ひとしずく',
    'loading.preparing': '紙を用意しています…', 'loading.bench': 'このPCの速度を測っています…', 'loading.verify': '紙のサイズを確認しています…',
    'loading.tierPick': '紙のサイズ: {tier} · 確認中…', 'loading.tierDown': '紙のサイズを{tier}に下げました…',
    'tier.low': '小 512×384', 'tier.mid': '中 768×576', 'tier.high': '大 1024×768', 'tier.auto': 'サイズ: 自動',
    'tier.title': '紙のサイズ（性能）', 'tier.confirm': '紙のサイズを変えると今の絵は消えます。続けますか？', 'tier.urlFixed': 'URLで固定: {tier}', 'tier.now': '現在: {tier}', 'tier.autoSuffix': '（自動）',
    'status.slow': 'フレームが低いため次回から{tier}', 'status.paper': '紙',
    'stage.dry': '乾燥', 'stage.damp': 'ほぼ乾燥', 'stage.moist': 'しっとり', 'stage.satin': '湿り', 'stage.shiny': 'かなり湿り', 'stage.soaked': 'びしょ濡れ',
    'palette.label': '色 · 最後は水のみ (W)', 'palette.water': '水のみ', 'pad.label': '横: 水を多く · 縦: 顔料を濃く',
    'preset.thin': '薄く', 'preset.normal': 'ふつう', 'preset.thick': '濃く', 'drop.label': 'しずく', 'drop.small': '小', 'drop.medium': '中', 'drop.large': '大',
    'line.title': '線画（ガイドのみ。絵の具は線を越えて広がります）', 'line.none': '線画なし', 'line.imported': '自分の絵', 'line.import': '自分の絵を読み込む…',
    'paper.title': '紙', 'paper.hotPress': '細目', 'paper.coldPress': '中目', 'paper.rough': '荒目',
    'btn.newPaper': '新しい紙', 'btn.wetPaper': '紙を湿らす', 'btn.wetPaper.title': '紙全体を湿らせる（ウェット・オン・ウェット: 広く不規則ににじむ）',
    'btn.dryer': 'ドライヤー', 'btn.dryer.title': '押している間乾く (D)', 'btn.undo': '元に戻す', 'btn.undo.title': '最後のしずくを取り消す (Ctrl+Z)', 'btn.clear': '消す', 'btn.clear.title': '紙を白紙にする',
    'btn.save': '保存', 'btn.save.title': 'ギャラリーに保存 (Ctrl+S)', 'btn.saved': '保存しました', 'btn.saveFail': '保存に失敗', 'btn.gallery': 'ギャラリー', 'btn.gallery.title': '保存した作品',
    'btn.export': '書き出し', 'btn.export.title': 'PNGで書き出す', 'btn.guide': 'ガイド', 'btn.guide.title': '最初の案内をもう一度見る', 'btn.info': '情報', 'btn.info.title': 'バージョン · オープンソース表記 · プライバシー',
    'lang.title': '言語 / Language',
    'import.title': '自分の絵を読み込む', 'import.intro': '黒い線画の画像（PNG/JPG）を読み込むと紙の上にガイドとして表示されます。絵の具は線を越えて広がります。画像はこのPCの外に出ません。読み込んだ画像の権利は利用者の責任です。',
    'import.prompt': 'プロンプトをコピー', 'import.copied': 'コピーしました', 'import.promptHint': 'AI画像生成に貼り付けて[主題]だけ埋めてください。', 'import.pasteHint': 'または画像をコピーして Ctrl+V',
    'import.sens': '線の感度', 'import.thick': '線を太く（細い線を最小幅に）', 'import.cancel': 'キャンセル', 'import.apply': 'この線画を使う', 'import.clipboard': 'クリップボード',
    'import.promptText': '[主題]の水彩塗り絵用の線画。白背景に黒い線のみ、陰影・グレー・彩色なし。\n線は均一な太さ、小さく複雑な領域を避け大きな面を中心に。横4:3、高解像度。',
    'gallery.title': 'ギャラリー', 'gallery.intro': '作品はこのPCにのみ保存されます。開くと保存した時のまま（濡れた状態まで）戻ります。', 'gallery.close': '閉じる', 'gallery.empty': 'まだ保存した作品がありません。描いて「保存」を押してください。',
    'gallery.open': '開く', 'gallery.delete': '削除', 'gallery.deleteConfirm': '「{title}」を削除しますか？', 'gallery.count': '{n}点', 'gallery.drops': '{n}滴', 'gallery.lineart': '線画', 'gallery.imported': '自分の絵', 'gallery.blank': '白紙',
    'export.title': '書き出し', 'export.intro': 'PNG 2048×1536。紙は滑らかに拡大し、線画は元の解像度で重ねます。', 'export.withLineArt': '線画を含める', 'export.png': 'PNGを保存', 'export.copy': 'クリップボードにコピー',
    'export.making': '作成中…', 'export.pngDone': 'PNGを保存しました: ピクチャ › Drop Bloom', 'export.copyDone': 'クリップボードにコピーしました。', 'export.fail': '書き出しに失敗', 'export.copyFail': 'コピーに失敗（ウィンドウをアクティブにしてください）', 'export.close': '閉じる', 'export.file': '水彩',
    'coach.skip': 'スキップ', 'coach.finish': '終了', 'coach.close': '案内を終える',
    'ob.tap': '紙のどこかを軽くタップしてみましょう。絵の具のひとしずくが自然に広がります。', 'ob.second': '別の色を選んで、その隣に落としてみましょう。二つの色が出会って混ざります。',
    'ob.water': '最後の白い丸（水のみ, W）を選び、色の上に水を落としてみましょう。花のように咲きます。', 'ob.dryer': 'ドライヤー(D)を押し続けると早く乾きます。乾いた後の質感を見てください。',
    'ob.lineart': '線画の上に描いてみましょう。点線の丸は落とすと良い場所です。線は絵の具を止めません。',
    'demo.title': 'デモ版', 'demo.body': 'この機能は製品版で使えます。デモでは線画3枚と白紙でシミュレーション全体を制限なく描けます。', 'demo.store': 'Steamで製品版を見る', 'demo.close': '閉じる', 'demo.badge': 'デモ',
    'info.title': '情報', 'info.version': 'バージョン', 'info.privacy': 'プライバシー: 作品・設定・ログはすべてこのPCにのみ保存され、サーバーへ送信しません。', 'info.licenses': 'オープンソース表記', 'info.policy': 'プライバシーポリシー', 'info.close': '閉じる',
    'fatal.titleWeb': 'このブラウザでは実行できません', 'fatal.hintWeb': 'PCの最新のChromeかEdgeで開いてください。絵の具はグラフィックチップ(WebGPU)で計算します。スマホは横向きで、機種によっては動きます。', 'fatal.title': 'このPCでは実行できません', 'fatal.noWebGPU': 'このPCのブラウザエンジンはWebGPUに対応していません。', 'fatal.noAdapter': 'WebGPU対応のグラフィックデバイスが見つかりません。', 'fatal.hint': 'グラフィックドライバーを最新に更新して再実行してください。Windows 10 64ビット以降とDirectX 12対応GPUが必要です。',
  },
};
Object.assign(DICT, EXTRA);
for (const l in PUZZLE) Object.assign(DICT[l], PUZZLE[l]);
for (const l in MASTERS) Object.assign(DICT[l], MASTERS[l]);
for (const l in MUSEUM) Object.assign(DICT[l], MUSEUM[l]);
for (const l in WEB) Object.assign(DICT[l], WEB[l]);
export const LANGS = { ko: '한국어', en: 'English', ja: '日本語', zh: '简体中文', 'zh-TW': '繁體中文', de: 'Deutsch', fr: 'Français', es: 'Español', pt: 'Português (Brasil)', ru: 'Русский' };
// keys the Korean dictionary has that a language lacks (demo.* were dropped with the demo)
export const missingKeys = l => Object.keys(DICT.ko).filter(k => !k.startsWith('demo.') && !(k in (DICT[l] ?? {})));
const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
// a BCP-47 system tag → one of ours: zh-TW / zh-HK / zh-Hant → zh-TW, zh-* → zh, pt-* → pt, es-* → es
export function matchLang(tag) {
  const s = String(tag || '');
  if (DICT[s]) return s;
  if (/^zh(-|$)/i.test(s)) return /hant|tw|hk|mo/i.test(s) ? 'zh-TW' : 'zh';
  const two = s.slice(0, 2).toLowerCase();
  return DICT[two] ? two : null;
}
export function detectLang() {
  const q = new URLSearchParams(location.search).get('lang');
  if (DICT[q]) return q;
  const saved = read('wc.lang'); if (DICT[saved]) return saved;
  return matchLang(navigator.language || 'ko') ?? 'en';
}
let lang = detectLang();
export const getLang = () => lang;
export function setLang(l) { if (!DICT[l]) return; lang = l; try { localStorage.setItem('wc.lang', l); } catch {} apply(); document.documentElement.lang = l; for (const fn of listeners) fn(l); }
const listeners = new Set();
export const onLang = fn => { listeners.add(fn); return () => listeners.delete(fn); };
// In a plain browser (no Electron bridge) the can't-run notice talks about the browser, not the PC (web build, 12-19).
const WEB_BUILD = typeof document !== 'undefined' && document.documentElement.hasAttribute('data-web');
const WEB_KEYS = { 'fatal.title': 'fatal.titleWeb', 'fatal.hint': 'fatal.hintWeb' };
export function t(key, vars) {
  if (WEB_KEYS[key] && !globalThis.desk && DICT[lang][WEB_KEYS[key]]) key = WEB_KEYS[key];
  if (WEB_BUILD && DICT[lang][key + '@web'] != null) key += '@web';   // the web build has no museum (i18n.web.js)
  let s = DICT[lang][key] ?? DICT.en[key] ?? DICT.ko[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
  return s;
}
// Static markup: data-i18n = textContent key, data-i18n-title = title key, data-i18n-html keeps children (sets first text node).
export function apply(root = document) {
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-i18n-title]')) el.title = t(el.dataset.i18nTitle);
  for (const el of root.querySelectorAll('[data-i18n-placeholder]')) el.placeholder = t(el.dataset.i18nPlaceholder);
  for (const el of root.querySelectorAll('[data-i18n-text]')) { const n = [...el.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()); if (n) n.textContent = ' ' + t(el.dataset.i18nText) + ' '; }
  document.title = t('app.title');
  document.documentElement.lang = lang;
}
// a bundled line art's title in the current language (manifest: title = ko, title_en, title_ja,
// title_zh, title_zh-TW, title_de, …; Traditional Chinese falls back to Simplified, all to English)
export const lineTitle = e => (lang === 'ko' ? e.title : e[`title_${lang}`] ?? (lang === 'zh-TW' ? e.title_zh : undefined) ?? e.title_en ?? e.title);
