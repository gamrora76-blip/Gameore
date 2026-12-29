export const sports = ['Cricket', 'Football', 'Badminton', 'Tennis', 'Basketball', 'Volleyball']

// Sample facility listings, one branch per card. Distances are illustrative.
export const venues = [
  ['Boundary Box', 'Madhapur', 0, 950, 4.9, 1.2, false],
  ['Kickoff Arena', 'Kondapur', 1, 1200, 4.8, 2.4, false],
  ['Shuttle Park', 'Gachibowli', 2, 450, 4.7, 3.1, true],
  ['Baseline Club', 'Jubilee Hills', 3, 650, 4.6, 4.3, false],
  ['Hoop Central', 'Kukatpally', 4, 800, 4.8, 5.2, true],
  ['Ace Sports Hub', 'Hitech City', 5, 600, 4.5, 6.1, false],
].map(([name, area, id, price, rating, distance, indoor]) => ({
  name, area, id, price, rating, distance, sport: sports[id], type: indoor ? 'Indoor' : 'Outdoor'
}))
