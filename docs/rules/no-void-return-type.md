# no-void-return-type

Removes a `void` return type from functions and methods, and a `Promise<void>` return type from async
ones, when TypeScript would infer the same type without it. The annotation adds noise without telling the
reader anything the body doesn't.

The rule only changes a function with a block body that never returns a value, since that is when the
inferred type is `void`. It leaves these alone:

- An expression-bodied arrow function, such as `(item): void => list.push(item)`, where `void`
  deliberately discards the value of the expression.
- A function that returns a value, such as `run(): void { return other(); }`, whose inferred type
  would be that value's type instead.
- `Promise<void>` on a function that isn't `async`, which returns a promise it got from elsewhere.
- A getter, which TypeScript requires to return a value unless its type says otherwise.
- A function expression or arrow function whose body ends in `throw`, which TypeScript would type as
  returning `never`. Methods and function declarations are still inferred as `void`, so they are fixed.
- A generator.
- Signatures without a body, such as overloads, abstract methods, `declare function`, interface
  members, and function types, which have nothing to infer from.

## Example

```ts
class Example {
	async save(): Promise<void> {
		await this.api.save();
	}

	reset(): void {
		this.value = null;
	}
}
```

Gets autofixed to:

```ts
class Example {
	async save() {
		await this.api.save();
	}

	reset() {
		this.value = null;
	}
}
```

A return type with a comment inside it is reported but not fixed, so the comment isn't lost.
