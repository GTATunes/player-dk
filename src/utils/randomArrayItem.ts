export default function randomArrayItem<T>(array: T[]): T {
    if (array.length === 0) {
        throw new Error('Provided array must not be empty.');
    }

    const arrayIndex = Math.floor(Math.random() * (array.length - 1));

    return array[arrayIndex];
}
