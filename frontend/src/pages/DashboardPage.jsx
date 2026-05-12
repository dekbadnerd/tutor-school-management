import { useCallback, useEffect, useState } from 'react'

import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

import PageCard from '../components/PageCard'
import { useToast } from '../components/useToast'
import { getDashboardStats } from '../services/dashboard'

export default function DashboardPage() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(false)
  const { pushToast } = useToast()

  const fetchDashboardStats = useCallback(async () => {
    try {
      setLoading(true)
      const data = await getDashboardStats()
      setStats(data)
    } catch (error) {
      pushToast(error.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [pushToast])

  useEffect(() => {
    queueMicrotask(() => {
      fetchDashboardStats()
    })
  }, [fetchDashboardStats])

  const StatCard = ({ label, value, icon, color }) => (
    <div
      className={`rounded-2xl border border-stone-200 bg-white p-6 shadow-sm transition hover:shadow-md ${
        color === 'emerald'
          ? 'hover:border-emerald-200'
          : color === 'blue'
            ? 'hover:border-blue-200'
            : 'hover:border-amber-200'
      }`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-stone-500">{label}</p>
          <p
            className={`mt-2 text-4xl font-bold ${
              color === 'emerald'
                ? 'text-emerald-600'
                : color === 'blue'
                  ? 'text-blue-600'
                  : 'text-amber-600'
            }`}
          >
            {value !== null && value !== undefined ? value : '-'}
          </p>
        </div>
        <div
          className={`flex h-16 w-16 items-center justify-center rounded-2xl ${
            color === 'emerald'
              ? 'bg-emerald-100 text-emerald-600'
              : color === 'blue'
                ? 'bg-blue-100 text-blue-600'
                : 'bg-amber-100 text-amber-600'
          }`}
        >
          {icon}
        </div>
      </div>
    </div>
  )

  const CHART_COLORS = [
    '#10b981', // emerald
    '#3b82f6', // blue
    '#f59e0b', // amber
    '#ec4899', // pink
    '#8b5cf6', // purple
  ]

  return (
    <PageCard title="Dashboard" subtitle="Overview of your tutor school">
      <div className="space-y-8">
        {loading && !stats ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-stone-900"></div>
          </div>
        ) : stats ? (
          <>
            {/* Summary Cards */}
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <StatCard
                label="Total Students"
                value={stats.total_students}
                icon={
                  <svg
                    className="h-8 w-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4.354a4 4 0 110 5.292M15 12H9m6 0a6 6 0 11-12 0 6 6 0 0112 0z"
                    />
                  </svg>
                }
                color="emerald"
              />
              <StatCard
                label="Total Courses"
                value={stats.total_courses}
                icon={
                  <svg
                    className="h-8 w-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 6.253v13m0-13C6.5 6.253 2 10.998 2 17s4.5 10.747 10 10.747c5.5 0 10-4.998 10-10.747S17.5 6.253 12 6.253z"
                    />
                  </svg>
                }
                color="blue"
              />
              <StatCard
                label="Total Enrollments"
                value={stats.total_enrollments}
                icon={
                  <svg
                    className="h-8 w-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                }
                color="amber"
              />
            </div>

            {/* Course Analytics Charts */}
            {stats.courses_analytics && stats.courses_analytics.length > 0 && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-stone-900">
                  Course Analytics
                </h3>

                <div className="grid gap-6 lg:grid-cols-2">
                  {/* Enrollments per Course - Bar Chart */}
                  <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
                    <h4 className="mb-4 text-base font-medium text-stone-800">
                      Enrollments per Course
                    </h4>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={stats.courses_analytics}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                        <XAxis
                          dataKey="course_name"
                          tick={{ fontSize: 12, fill: '#78716c' }}
                        />
                        <YAxis tick={{ fontSize: 12, fill: '#78716c' }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#fafaf9',
                            border: '1px solid #e7e5e4',
                            borderRadius: '8px',
                          }}
                        />
                        <Bar
                          dataKey="total_enrolled"
                          fill="#10b981"
                          radius={[8, 8, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Student Distribution - Pie Chart */}
                  <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
                    <h4 className="mb-4 text-base font-medium text-stone-800">
                      Student Distribution
                    </h4>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={stats.courses_analytics}
                          dataKey="total_enrolled"
                          nameKey="course_name"
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          label
                        >
                          {stats.courses_analytics.map((entry, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={CHART_COLORS[index % CHART_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Course Capacity Utilization - Stacked Bar Chart */}
                <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
                  <h4 className="mb-4 text-base font-medium text-stone-800">
                    Course Capacity Utilization
                  </h4>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart
                      data={stats.courses_analytics.map((course) => ({
                        ...course,
                        available: course.max_seats - course.total_enrolled,
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                      <XAxis
                        dataKey="course_name"
                        tick={{ fontSize: 12, fill: '#78716c' }}
                      />
                      <YAxis tick={{ fontSize: 12, fill: '#78716c' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#fafaf9',
                          border: '1px solid #e7e5e4',
                          borderRadius: '8px',
                        }}
                      />
                      <Legend />
                      <Bar dataKey="total_enrolled" fill="#10b981" name="Enrolled" />
                      <Bar dataKey="available" fill="#f3f4f6" name="Available" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Course Details Table */}
                <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
                  <h4 className="mb-4 text-base font-medium text-stone-800">
                    Course Details
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-stone-200">
                          <th className="px-4 py-2 text-left font-medium text-stone-600">
                            Course Name
                          </th>
                          <th className="px-4 py-2 text-center font-medium text-stone-600">
                            Enrolled
                          </th>
                          <th className="px-4 py-2 text-center font-medium text-stone-600">
                            Max Seats
                          </th>
                          <th className="px-4 py-2 text-right font-medium text-stone-600">
                            Utilization
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.courses_analytics.map((course) => (
                          <tr
                            key={course.course_id}
                            className="border-b border-stone-100 hover:bg-stone-50"
                          >
                            <td className="px-4 py-3 text-stone-800">
                              {course.course_name}
                            </td>
                            <td className="px-4 py-3 text-center text-stone-700">
                              {course.total_enrolled}
                            </td>
                            <td className="px-4 py-3 text-center text-stone-700">
                              {course.max_seats}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <div className="h-2 w-24 rounded-full bg-stone-200">
                                  <div
                                    className={`h-full rounded-full transition ${
                                      course.utilization_percentage >= 80
                                        ? 'bg-rose-500'
                                        : course.utilization_percentage >= 50
                                          ? 'bg-amber-500'
                                          : 'bg-emerald-500'
                                    }`}
                                    style={{
                                      width: `${course.utilization_percentage}%`,
                                    }}
                                  ></div>
                                </div>
                                <span className="w-12 text-right font-medium text-stone-700">
                                  {course.utilization_percentage}%
                                </span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : null}
      </div>
    </PageCard>
  )
}
