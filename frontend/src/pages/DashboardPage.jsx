import { useCallback, useEffect, useState } from 'react'

import {
  UserGroupIcon,
  CurrencyDollarIcon,
  BanknotesIcon,
  AcademicCapIcon,
} from '@heroicons/react/24/outline'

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


const StatCard = ({ label, value, icon, color }) => {
  const colorStyles = {
    emerald: 'hover:border-emerald-200 text-emerald-600 bg-emerald-100',
    blue: 'hover:border-blue-200 text-blue-600 bg-blue-100',
    amber: 'hover:border-amber-200 text-amber-600 bg-amber-100',
    purple: 'hover:border-purple-200 text-purple-600 bg-purple-100',
  }

  const theme = colorStyles[color] || colorStyles.blue

  return (
    <div
      className={`rounded-2xl border border-stone-200 bg-white p-6 shadow-sm transition hover:shadow-md ${theme.split(' ')[0]}`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-stone-500">{label}</p>
          <p className={`mt-2 text-3xl font-bold ${theme.split(' ')[1]}`}>
            {value !== null && value !== undefined ? value : '-'}
          </p>
        </div>
        <div
          className={`flex h-14 w-14 items-center justify-center rounded-2xl ${theme.split(' ')[2]} ${theme.split(' ')[1]}`}
        >
          {icon}
        </div>
      </div>
    </div>
  )
}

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
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Total Students"
                value={stats.total_students}
                icon={<UserGroupIcon className="h-8 w-8" />}
                color="emerald"
              />
              <StatCard
                label="Total Revenue"
                value={`${Number(stats.total_revenue || 0).toLocaleString()} ฿`}
                icon={<CurrencyDollarIcon className="h-8 w-8" />}
                color="blue"
              />
              <StatCard
                label="Pending Revenue"
                value={`${Number(stats.pending_revenue || 0).toLocaleString()} ฿`}
                icon={<BanknotesIcon className="h-8 w-8" />}
                color="amber"
              />
              <StatCard
                label="Total Courses"
                value={stats.total_courses}
                icon={<AcademicCapIcon className="h-8 w-8" />}
                color="purple"
              />
            </div>

            {/* Course Analytics Charts */}
            {stats.courses_analytics && stats.courses_analytics.length > 0 && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-stone-900">
                  Course & Revenue Analytics
                </h3>

                {/* Row 1: Revenue by Course + Invoice Status Distribution */}
                <div className="grid gap-6 lg:grid-cols-2">
                  {/* Revenue by Course - Bar Chart */}
                  <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
                    <h4 className="mb-4 text-base font-medium text-stone-800">
                      Revenue by Course
                    </h4>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={stats.courses_analytics}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                        <XAxis
                          dataKey="course_name"
                          tick={{ fontSize: 12, fill: '#78716c' }}
                        />
                        <YAxis
                          tick={{ fontSize: 12, fill: '#78716c' }}
                          tickFormatter={(value) => `฿${(value / 1000).toFixed(0)}k`}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#fafaf9',
                            border: '1px solid #e7e5e4',
                            borderRadius: '8px',
                          }}
                          formatter={(value) => `฿${Number(value).toLocaleString()}`}
                        />
                        <Bar
                          dataKey="course_revenue"
                          fill="#8b5cf6"
                          radius={[8, 8, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Invoice Status Distribution - Pie Chart */}
                  {stats.invoice_breakdown && stats.invoice_breakdown.length > 0 && (
                    <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
                      <h4 className="mb-4 text-base font-medium text-stone-800">
                        Invoice Status Distribution
                      </h4>
                      <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                          <Pie
                            data={stats.invoice_breakdown}
                            dataKey="count"
                            nameKey="status"
                            cx="50%"
                            cy="50%"
                            outerRadius={80}
                            label
                          >
                            {stats.invoice_breakdown.map((entry) => {
                              let color = '#10b981' // emerald (paid)
                              if (entry.status === 'awaiting_confirmation') {
                                color = '#3b82f6' // blue
                              } else if (entry.status === 'pending') {
                                color = '#f59e0b' // amber
                              }
                              return (
                                <Cell key={`cell-${entry.status}`} fill={color} />
                              )
                            })}
                          </Pie>
                          <Tooltip formatter={(value) => `${value} invoices`} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                {/* Row 2: Teacher Workload */}
                {stats.teachers_analytics && stats.teachers_analytics.length > 0 && (
                  <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
                    <h4 className="mb-4 text-base font-medium text-stone-800">
                      Teacher Workload
                    </h4>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart
                        data={stats.teachers_analytics}
                        layout="vertical"
                        margin={{ top: 5, right: 30, left: 150, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                        <XAxis type="number" tick={{ fontSize: 12, fill: '#78716c' }} />
                        <YAxis
                          type="category"
                          dataKey="teacher_name"
                          tick={{ fontSize: 12, fill: '#78716c' }}
                          width={140}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#fafaf9',
                            border: '1px solid #e7e5e4',
                            borderRadius: '8px',
                          }}
                          formatter={(value) => `${value} students`}
                        />
                        <Bar
                          dataKey="total_students"
                          fill="#ec4899"
                          radius={[0, 8, 8, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {/* Row 3: Course Capacity Utilization + Course Details Table */}
                <div className="grid gap-6 lg:grid-cols-2">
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
                        <Bar dataKey="total_enrolled" fill="#10b981" name="Enrolled" stackId="a" />
                        <Bar dataKey="available" fill="#f3f4f6" name="Available" stackId="a" />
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
                              Max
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
              </div>
            )}

            {/* Recent Invoices */}
            {stats.recent_invoices && stats.recent_invoices.length > 0 && (
              <div className="space-y-6 pt-4">
                <h3 className="text-lg font-semibold text-stone-900">
                  Recent Invoices
                </h3>
                <div className="rounded-2xl border border-stone-200 bg-white shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-stone-200 bg-stone-50">
                          <th className="px-6 py-4 text-left font-medium text-stone-600">ID</th>
                          <th className="px-6 py-4 text-left font-medium text-stone-600">Student Name</th>
                          <th className="px-6 py-4 text-left font-medium text-stone-600">Status</th>
                          <th className="px-6 py-4 text-right font-medium text-stone-600">Amount</th>
                          <th className="px-6 py-4 text-right font-medium text-stone-600">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.recent_invoices.map((invoice) => (
                          <tr key={invoice.id} className="border-b border-stone-100 hover:bg-stone-50">
                            <td className="px-6 py-4 font-medium text-stone-800">#{invoice.id}</td>
                            <td className="px-6 py-4 text-stone-800">{invoice.student_name}</td>
                            <td className="px-6 py-4">
                              <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
                                invoice.status === 'paid' ? 'bg-emerald-100 text-emerald-800' :
                                invoice.status === 'awaiting_confirmation' ? 'bg-amber-100 text-amber-800' :
                                'bg-rose-100 text-rose-800'
                              }`}>
                                {invoice.status.replace('_', ' ').toUpperCase()}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right font-medium text-stone-800">
                              {Number(invoice.amount).toLocaleString()} ฿
                            </td>
                            <td className="px-6 py-4 text-right text-stone-500">
                              {new Date(invoice.created_at).toLocaleDateString()}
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
