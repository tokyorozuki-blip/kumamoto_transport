/**
 * 熊本県および近隣地域の転院搬送受け入れ医療機関 マスターデータ（全33施設）
 * 翌日搬送受け入れ & 搬送調整管理対応
 */
const initialHospitalsData = [
  { id: 1, name: "宇城総合病院", area: "宇城市", phone: "0964-32-3111", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 2, name: "熊本大学病院", area: "熊本市", phone: "096-373-5111", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 3, name: "国立病院機構熊本再春医療センター", area: "熊本市", phone: "096-242-1000", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 4, name: "熊本赤十字病院", area: "熊本市", phone: "096-384-2111", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 5, name: "国立病院機構 熊本医療センター", area: "熊本市", phone: "096-353-6501", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 6, name: "熊本市民病院", area: "熊本市", phone: "096-365-1711", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 7, name: "熊本中央病院", area: "熊本市", phone: "096-370-3111", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 8, name: "済生会熊本病院", area: "熊本市", phone: "096-351-8000", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 9, name: "熊本整形外科病院", area: "熊本市", phone: "096-366-3666", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 10, name: "西日本病院", area: "熊本市", phone: "096-380-1111", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 11, name: "南熊本病院", area: "熊本市", phone: "096-366-1268", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 12, name: "井上整形外科病院", area: "熊本市", phone: "096-364-5511", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 13, name: "南部中央病院", area: "熊本市", phone: "096-357-3322", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 14, name: "熊本機能病院", area: "熊本市", phone: "096-345-8111", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 15, name: "保田窪整形外科病院", area: "熊本市", phone: "096-381-8711", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 16, name: "成尾整形外科病院", area: "熊本市", phone: "096-371-1188", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 17, name: "江南病院", area: "熊本市", phone: "096-375-1112", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 18, name: "にしくまもと病院", area: "熊本市", phone: "096-358-1118", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 19, name: "朝日野総合病院", area: "熊本市", phone: "096-344-3000", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 20, name: "武蔵丘病院", area: "熊本市", phone: "096-339-1160", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 21, name: "熊本セントラル病院", area: "大津町", phone: "096-285-5453", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 22, name: "熊本リハビリテーション病院", area: "菊陽町", phone: "096-232-3111", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 23, name: "熊本回生会病院", area: "嘉島町", phone: "096-237-1133", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 24, name: "くまもと県北病院", area: "玉名市", phone: "0968-73-5000", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 25, name: "山鹿市民医療センター", area: "山鹿市", phone: "0968-44-2185", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 26, name: "荒尾市立有明医療センター", area: "荒尾市", phone: "0968-63-1115", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 27, name: "人吉医療センター", area: "人吉市", phone: "0966-22-2191", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 28, name: "国保水俣市立総合医療センター", area: "水俣市", phone: "0966-63-2101", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 29, name: "天草地域医療センター", area: "天草市", phone: "0969-24-4111", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 30, name: "天草中央病院", area: "天草市", phone: "0969-22-0011", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 31, name: "大牟田天領病院", area: "大牟田市", phone: "0944-54-8482", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 32, name: "済生会大牟田病院", area: "大牟田市", phone: "0944-53-2488", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null },
  { id: 33, name: "公立多良木病院", area: "多良木町", phone: "096-642-1560", isAvailable: true, availableCount: 0, adjustedCount: 0, note: "なし", updaterName: "", lastUpdated: null }
];
