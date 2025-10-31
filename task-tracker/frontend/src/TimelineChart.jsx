// frontend/src/TimelineChart.jsx

import React from 'react';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

// Register the components Chart.js needs
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

// This component receives the 'tasks' list as a prop
function TimelineChart({ tasks }) {
  
  // 1. Process the task data
  // We count how many tasks are due on each specific date
  const tasksByDate = tasks
    .filter(task => task.status !== 'Done') // Only show open/in-progress tasks
    .reduce((accumulator, task) => {
      const date = task.due_date;
      if (!accumulator[date]) {
        accumulator[date] = 0;
      }
      accumulator[date]++;
      return accumulator;
    }, {});

  // 2. Sort the dates for the chart's X-axis
  const sortedDates = Object.keys(tasksByDate).sort(
    (a, b) => new Date(a) - new Date(b)
  );

  // 3. Format the data for Chart.js
  const chartData = {
    labels: sortedDates, // The X-axis labels (dates)
    datasets: [
      {
        label: 'Tasks Due',
        // The Y-axis data (count for each date)
        data: sortedDates.map(date => tasksByDate[date]), 
        backgroundColor: 'rgba(0, 123, 255, 0.5)',
        borderColor: 'rgba(0, 123, 255, 1)',
        borderWidth: 1,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: false, // Title is in the <h2> in App.jsx
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          stepSize: 1 // Only show whole numbers (1, 2, 3)
        }
      },
    },
  };

  // 4. Render the Bar chart
  return <Bar options={options} data={chartData} />;
}

export default TimelineChart;