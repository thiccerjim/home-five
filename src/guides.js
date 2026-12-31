// Original side-view diagrams. Points mark the head, shoulder, hip, knee, ankle, elbow and hand.
const upright=[[66,24],[65,44],[62,81],[66,108],[65,135],[69,63],[78,45]]
export const guides={
  squat:['Hold two dumbbells beside the shoulders with elbows slightly forward. Stand with feet about shoulder-width apart.',
    'Brace, bend at hips and knees, and descend to a depth you control. Stand by pushing through the whole foot.',
    'Avoid lifting your heels, letting knees collapse inward, or losing your brace.','Quadriceps, glutes and trunk',
    upright,[[76,49],[74,67],[51,98],[83,101],[64,135],[80,80],[88,66]]],
  bench:['Lie on the flat bench with feet planted. Start with dumbbells over the chest and wrists stacked.',
    'Lower with upper arms angled roughly 30–60° from your sides. Pause under control and press up.',
    'Avoid bouncing, flaring the elbows straight out, or letting the wrists fold back.','Chest, triceps and front shoulders',
    [[31,78],[53,88],[91,91],[119,108],[117,135],[54,60],[54,39]],
    [[31,78],[53,88],[91,91],[119,108],[117,135],[55,102],[55,77]],'bench'],
  row:['Hold two dumbbells and hinge at the hips with soft knees. Let the arms hang.',
    'Keep your torso still and pull your elbows back toward your ribs. Lower slowly until the arms are long.',
    'Avoid rounding your back, shrugging, or jerking your torso to lift.','Lats, upper back and biceps',
    [[101,55],[89,74],[51,93],[67,111],[59,135],[92,101],[93,124]],
    [[101,55],[89,74],[51,93],[67,111],[59,135],[63,77],[77,96]]],
  curl:['Stand tall with a dumbbell in each hand, elbows close to your sides.',
    'Curl the dumbbells without moving the upper arms. Lower slowly to a comfortable straight-arm position.',
    'Avoid swaying, leaning back, or letting your elbows travel forward.','Biceps and forearms',
    [[66,24],[65,44],[62,81],[66,108],[65,135],[65,67],[69,89]],
    [[66,24],[65,44],[62,81],[66,108],[65,135],[65,67],[83,44]]],
  crunch:['Lie on the floor with knees bent. Hold one dumbbell close against your chest with both hands.',
    'Exhale and curl your shoulders off the floor. Pause briefly, then lower with control.',
    'Avoid pulling the neck, swinging the weight, or turning the movement into a sit-up.','Rectus abdominis',
    [[25,115],[45,125],[82,128],[105,103],[122,135],[65,122],[58,104]],
    [[33,99],[51,111],[82,128],[105,103],[122,135],[69,118],[64,100]]],
  rdl:['Stand with a dumbbell in each hand in front of your thighs. Unlock your knees.',
    'Push your hips back while the weights slide close to the legs. Stop at a controlled hamstring stretch, then stand tall.',
    'Avoid rounding your back, pushing the weights forward, or squatting the dumbbells down.','Hamstrings, glutes and spinal erectors',
    [[66,24],[65,44],[62,81],[66,108],[65,135],[73,61],[79,84]],
    [[103,59],[90,78],[49,88],[66,108],[60,135],[91,99],[83,120]]],
  press:['Stand with knees soft and dumbbells at shoulder height. Brace and keep ribs stacked over the pelvis.',
    'Press both weights overhead. Lower them to shoulder height under control.',
    'Avoid leaning back, pushing off with the legs, or twisting as you press.','Shoulders and triceps',
    upright,[[66,30],[65,50],[62,83],[66,109],[65,135],[69,26],[72,10]]],
  lunge:['Stand with one dumbbell at each side. Keep your feet hip-width apart.',
    'Step back and lower the rear knee toward the floor. Push through the front foot to return. Perform the target on both legs.',
    'Avoid crossing the feet, letting the front knee cave in, or bouncing off the rear knee.','Quadriceps, glutes and adductors',
    [[66,24],[65,44],[62,81],[66,108],[65,135],[65,67],[67,92]],
    [[77,36],[76,57],[74,93],[100,107],[102,135],[78,80],[79,105],[45,124],[23,128]]],
  reverse:['Lie on the floor and bring your knees above your hips, bent about 90°.',
    'Exhale, tip your pelvis back, and curl your hips slightly off the floor. Lower slowly while keeping the knees bent.',
    'Avoid swinging the legs, arching your lower back, or rolling onto your neck.','Rectus abdominis',
    [[24,123],[44,128],[84,129],[83,98],[111,98],[58,133],[76,133]],
    [[24,123],[44,128],[78,113],[62,86],[87,77],[58,133],[76,133]]],
}
export function diagram(key) {
  const [, , , , a,b,bench]=guides[key]
  function frame(points,offset) {
    const [head,shoulder,hip,knee,ankle,elbow,hand,rearKnee,rearAnkle]=points
    const line=(...pair)=>'<polyline points="'+pair.map(p=>p.join(',')).join(' ')+'"/>'
    return `<g transform="translate(${offset} 8)">
    <path d="M10 137H142" stroke="#a6b2a0" stroke-width="1"/>
    ${bench?`<path d="M16 97H104M31 98V136M92 98V136" stroke="#859684" stroke-width="5"/>`:''}
    <g fill="none" stroke="#29543b" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="${head[0]}" cy="${head[1]}" r="8" fill="#dde7cf"/>
    ${line(shoulder,hip,knee,ankle,[ankle[0]+10,ankle[1]])}
    ${rearKnee?line(hip,rearKnee,rearAnkle,[rearAnkle[0]-4,135]):''}
    ${line(shoulder,elbow,hand)}
    </g>${key==='reverse'?'':`<path d="M${hand[0]-10} ${hand[1]}h20 m-17 -5v10 m14 -10v10" stroke="#19281d" stroke-width="3" stroke-linecap="round"/>`}
    </g>`
  }
  return `<svg class="diagram" viewBox="0 0 304 171" role="img" aria-label="Side view of the start and finish positions">
  ${frame(a,1)}${frame(b,151)}
  <text x="76" y="161" text-anchor="middle">Start</text><text x="226" y="161" text-anchor="middle">Finish</text></svg>`
}
