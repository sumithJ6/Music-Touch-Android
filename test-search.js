fetch('http://localhost:3000/api/search?q=beatles').then(r => r.json()).then(d => console.log(d.results[0])).catch(console.error)
