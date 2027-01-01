// Use a fresh channel per visit, scoped to the game which opened this scene.
export function connect(){
  if(window.parent===window){
    document.querySelector('#veil p').textContent='Oyunda Harita → Sefer → Zindanlar ekranından zindana gir.'
    return Promise.reject(new Error('Game session required'))
  }
  const {port1,port2}=new MessageChannel()
  const send=message=>port1.postMessage(message)
  return new Promise(resolve=>{
    port1.onmessage=({data})=>{
      port1.onmessage=null
      resolve({profile:data.profile,progress:data.progress,send})
    }
    window.parent.postMessage('inferno:connect',location.origin,[port2])
  })
}
