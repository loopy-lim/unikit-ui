SELECT name AS statistic, value FROM stats WHERE severity = 'data_loss' AND value > 0;

SELECT jank_type, count(*) AS frames
FROM actual_frame_timeline_slice
JOIN process USING (upid)
WHERE process.name = 'com.anonymous.unikitexpo'
GROUP BY jank_type;

SELECT thread.name AS thread, round(sum(sched.dur) / 1e6, 1) AS cpu_ms, count(*) AS dispatches
FROM sched JOIN thread USING (utid) JOIN process USING (upid)
WHERE process.name = 'com.anonymous.unikitexpo' AND sched.dur > 0
GROUP BY thread.name ORDER BY cpu_ms DESC LIMIT 12;

SELECT
  thread.name AS thread,
  CASE WHEN slice.name GLOB 'DrawFrames *' THEN 'DrawFrames' ELSE slice.name END AS event,
  count(*) AS occurrences,
  round(sum(slice.dur) / 1e6, 1) AS inclusive_ms
FROM slice
JOIN thread_track ON thread_track.id = slice.track_id
JOIN thread ON thread.utid = thread_track.utid
JOIN process USING (upid)
WHERE process.name = 'com.anonymous.unikitexpo' AND slice.dur >= 0 AND (
  slice.name GLOB 'DrawFrames *' OR slice.name IN (
    'input', 'traversal', 'Record View#draw()',
    'MountItemDispatcher::mountViews mountItems to execute',
    'IntBufferBatchMountItem::mountViews', 'ReactScrollView.onScrollChanged'
  )
)
GROUP BY thread.name, event ORDER BY inclusive_ms DESC;
