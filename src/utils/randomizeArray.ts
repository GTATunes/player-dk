export default function randomizeArray<T>(array: T[], iterations: number = 0): T[] {
    const newArray = [...array];

    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }

    if (iterations > 0) {
        randomizeArray(newArray, iterations - 1);
    }

    return newArray;
}
