import type { ReactNode } from 'react'
import { ResponsiveOverlay } from '../components/ResponsiveOverlay'
import { TRACKS, trackFor } from '../data/tracks'
import type { ActivePanel, TrackId } from '../types/somi'
import { FRIENDS, GENDERS, LIGHTS, SEASONS, type IslandPrefs } from './preferences'
import { Icon } from './Icon'
import { Portrait } from './Portrait'

const stories: Record<TrackId, [string, string]> = {
  'cloud-forest': ['小熊把最後一片雲拉到肩上，整座山跟著打了個呵欠。', '小熊在寫一段程式，好讓每朵雲都找到回家的路。'],
  'firefly-creek': ['樹蛙慢慢數著螢火蟲，數到第七隻，忘了下一個數字。', '樹蛙開了間小咖啡店，溪水負責把香氣送到下游。'],
  'moon-tide': ['白海豚把心事說給貝殼聽，聽著聽著，貝殼先睡著了。', '白海豚調好電台，燈塔閃兩下，遠方的船就收得到。'],
  'bamboo-rain': [
    '藍鵲收起長長的尾羽，竹葉上的雨滴一顆一顆滑下來。',
    '藍鵲在屋簷下鋪開信紙，等雨滴替信的最後一句點上句點。',
  ],
  'starry-paddies': ['穿山甲在田埂捲成一顆小星球，把月亮也藏了進去。', '穿山甲讀到一半，夾進一片稻葉當書籤。'],
}

export function Story({ id, prefs }: { id: TrackId; prefs: IslandPrefs }) {
  const track = trackFor(id, prefs.mode)
  const pronoun = { girl: '她', boy: '他', neutral: FRIENDS[prefs.friend] }[prefs.gender]
  return (
    <>
      <strong>
        {track.animal} · {track.habitat}
      </strong>
      <p>{stories[id][prefs.mode === 'sleep' ? 0 : 1]}</p>
      <small>
        <Icon name="star" />
        {pronoun}收集了 {prefs.stamps.length} / {TRACKS.length} 顆星
      </small>
    </>
  )
}

function Choices<T extends string>({
  options,
  title,
  value,
  select,
  portrait,
}: {
  options: Record<T, string>
  title: string
  value: T
  select: (id: T) => void
  portrait?: (id: T) => ReactNode
}) {
  return (
    <fieldset>
      <legend>{title}</legend>
      <div className="somi-options">
        {(Object.keys(options) as T[]).map((id) => (
          <button
            key={id}
            className="somi-control somi-option"
            type="button"
            aria-pressed={value === id}
            onClick={() => select(id)}
          >
            {portrait?.(id)}
            {options[id]}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export function IslandPanels({
  panel,
  mobile,
  prefs,
  awake,
  update,
  close,
}: {
  panel: ActivePanel
  mobile: boolean
  prefs: IslandPrefs
  awake: boolean
  update: (patch: Partial<IslandPrefs>) => void
  close: (panel: 'profile' | 'island') => void
}) {
  const placement = mobile ? 'sheet' : 'modal'
  return (
    <>
      <ResponsiveOverlay
        id="profile"
        placement={placement}
        open={panel === 'profile'}
        ariaLabel="我的旅伴"
        triggerSelector=".passport"
        onClose={() => close('profile')}
      >
        <Choices
          portrait={(id) => <Portrait id={id} awake={awake} />}
          options={FRIENDS}
          title="角色"
          value={prefs.friend}
          select={(friend) => update({ friend })}
        />
        <Choices options={GENDERS} title="性別" value={prefs.gender} select={(gender) => update({ gender })} />
        <h3>
          星星圖鑑 · {prefs.stamps.length} / {TRACKS.length}
        </h3>
        <div className="collection">
          {TRACKS.map((track) => (
            <span key={track.id} data-earned={prefs.stamps.includes(track.id)} title={track.animal}>
              <Portrait
                id={track.id}
                awake={awake}
                alt={track.animal + (prefs.stamps.includes(track.id) ? ' 已收集' : ' 尚未收集')}
              />
              <Icon name="star" />
            </span>
          ))}
        </div>
        <p className="somi-secondary">
          {prefs.stamps.length === TRACKS.length
            ? '星星收齊了！旅伴戴上了金色小皇冠。'
            : '點故事書裡的動物讀故事，集滿五顆星送旅伴一頂小皇冠。'}
        </p>
      </ResponsiveOverlay>
      <ResponsiveOverlay
        id="island"
        placement={placement}
        open={panel === 'island'}
        ariaLabel="場景設定"
        triggerSelector=".settings"
        onClose={() => close('island')}
      >
        <Choices options={LIGHTS} title="時光" value={prefs.light} select={(light) => update({ light })} />
        <Choices options={SEASONS} title="季節" value={prefs.season} select={(season) => update({ season })} />
        <p className="somi-secondary">選擇「自動」會跟著裝置時間與台灣四季變換。播放睡眠曲時，靜置 15 秒會調暗畫面。</p>
      </ResponsiveOverlay>
    </>
  )
}
