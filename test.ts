async function test() {
  const res = await fetch("http://localhost:3000/api/suggestions?q=taylor");
  console.log(res.status);
  console.log(await res.text());
}
test();
