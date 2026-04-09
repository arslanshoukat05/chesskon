export function __awaiter(thisArg, _arguments, PromiseCtor, generator) {
  const PromiseImpl = PromiseCtor || Promise;

  function adopt(value) {
    return value instanceof PromiseImpl
      ? value
      : new PromiseImpl((resolve) => resolve(value));
  }

  return new PromiseImpl((resolve, reject) => {
    function fulfilled(value) {
      try {
        step(generatorInstance.next(value));
      } catch (error) {
        reject(error);
      }
    }

    function rejected(value) {
      try {
        step(generatorInstance.throw(value));
      } catch (error) {
        reject(error);
      }
    }

    function step(result) {
      if (result.done) {
        resolve(result.value);
        return;
      }

      adopt(result.value).then(fulfilled, rejected);
    }

    const generatorInstance = generator.apply(thisArg, _arguments || []);
    step(generatorInstance.next());
  });
}

export function __rest(source, excluded) {
  const target = {};

  for (const key in source) {
    if (
      Object.prototype.hasOwnProperty.call(source, key) &&
      !excluded.includes(key)
    ) {
      target[key] = source[key];
    }
  }

  if (source == null || typeof Object.getOwnPropertySymbols !== 'function') {
    return target;
  }

  for (const symbol of Object.getOwnPropertySymbols(source)) {
    if (
      !excluded.includes(symbol) &&
      Object.prototype.propertyIsEnumerable.call(source, symbol)
    ) {
      target[symbol] = source[symbol];
    }
  }

  return target;
}
