const flexColumns = [
  {
    "musicResponsiveListItemFlexColumnRenderer": {
      "text": {
        "runs": [
          { "text": "Mockingbird" }
        ]
      }
    }
  },
  {
    "musicResponsiveListItemFlexColumnRenderer": {
      "text": {
        "runs": [
          { "text": "Song" },
          { "text": " • " },
          { "text": "4:11" }
        ]
      }
    }
  }
];

const traverse = (data, ...keys) => {
  const again = (data2, key, deadEnd = false) => {
    const res = [];
    if (data2 instanceof Object && key in data2) {
      res.push(data2[key]);
      if (deadEnd) return res.length === 1 ? res[0] : res;
    }
    if (data2 instanceof Array) {
      res.push(...data2.map((v) => again(v, key)).flat());
    } else if (data2 instanceof Object) {
      res.push(
        ...Object.keys(data2).map((k) => again(data2[k], key)).flat()
      );
    }
    return res.length === 1 ? res[0] : res;
  };
  let result = data;
  for (const key of keys) {
    if (result instanceof Array) {
      result = result.map((r) => again(r, key, true)).flat();
    } else {
      result = again(result, key, true);
    }
  }
  return result;
};

const traverseList = (data, ...keys) => {
  return [traverse(data, ...keys)].flat();
};
const traverseString = (data, ...keys) => {
  return traverseList(data, ...keys).at(0) || "";
};

const columns = traverseList({flexColumns}, "flexColumns", "runs").flat();
console.log(columns);
console.log("artist name:", traverseString(columns[1], "text"));
