import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

/** Проверяет, что дата находится в будущем. */
export function IsFutureDate(validationOptions?: ValidationOptions) {
  return (object: object, propertyName: string): void => {
    registerDecorator({
      name: 'isFutureDate',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown): boolean {
          const date = new Date(String(value));
          return Number.isFinite(date.getTime()) && date.getTime() > Date.now();
        },
        defaultMessage(args: ValidationArguments): string {
          return `${args.property} должен быть датой в будущем.`;
        },
      },
    });
  };
}
