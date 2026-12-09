# vue-facing-decorator-prop-requirements

Requires every `@Prop` field of a `@Component` class to say whether the prop is required or what its default
is, and to be `readonly`. It applies to classes written with either
[vue-facing-decorator](https://github.com/facing-dev/vue-facing-decorator) or
[vue-property-decorator](https://github.com/kaorun343/vue-property-decorator).

A `@Prop` passes when its argument is an object literal holding exactly one of `default` or `required : true`.
The rule reports:

- `@Prop()` and `@Prop`, which declare neither. `@Prop()` is autofixed to `@Prop({ required : true })`.
- An options object with neither key, or with `required : false` and no default.
- An options object with both `default` and `required : true`, which contradict each other.
- Anything it can't read statically: a type shorthand such as `@Prop(Number)`, a variable such as
  `@Prop(options)`, or an object with a spread or computed key.
- A `@Prop` field that isn't `readonly`, autofixed by adding `readonly`.

## Which classes it checks

The rule only runs in a file that imports both decorators under their own names:

- `Component` and `Prop` from `vue-facing-decorator`, or from `vue-property-decorator`.
- With vue-property-decorator, `Component` may instead come from `vue-class-component`, as a named or
  default import.

An aliased import, such as `import { Prop as P }`, turns the rule off for that file. A `@Prop` field outside a
class decorated with `@Component` is ignored. `@Model`, `@PropSync` and `@VModel` are not checked.

## Example

```ts
import { Component, Prop, Vue } from 'vue-property-decorator';

@Component
export default class Example extends Vue {
	@Prop()
	label!: string;

	@Prop({ type : Number })
	readonly count!: number;
}
```

`label` gets autofixed to `@Prop({ required : true }) readonly label!: string;`. `count` is reported and needs a
`default` or `required : true` added by hand.
