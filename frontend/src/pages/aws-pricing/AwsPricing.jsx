
import { useEffect, useState } from 'react'
import {
  Cloud,
  DollarSign,
  Server,
  Cpu,
  HardDrive,
  RefreshCw,
  Search,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'

import { getAwsEc2Pricing } from '../../services/awsPricingService'
import { getAvailableAwsRegions } from '../../services/ec2DiscoveryService'

const INSTANCE_TYPES = [
  't2.micro',
  't3.micro',
  't3.small',
  't3.medium',
  't3.large',
  't3a.micro',
  'm5.large',
  'm6i.large',
  'c5.large',
  'c6i.large',
  'r5.large',
  'r6i.large',
]

function AwsPricing() {
  const [instanceType, setInstanceType] = useState('t3.micro')
  const [operatingSystem, setOperatingSystem] = useState('Linux')
  const [regions, setRegions] = useState([])
  const [selectedRegions, setSelectedRegions] = useState(['ap-south-1'])

  const [pricingData, setPricingData] = useState(null)
  const [loadingRegions, setLoadingRegions] = useState(true)
  const [loadingPricing, setLoadingPricing] = useState(false)
  const [error, setError] = useState('')

  // Load available AWS regions.
  useEffect(() => {
    const loadRegions = async () => {
      try {
        setLoadingRegions(true)
        const result = await getAvailableAwsRegions()

        if (!result.success) {
          throw new Error('Unable to retrieve AWS regions.')
        }

        setRegions(result.regions || [])
      } catch (err) {
        setError(
          err.response?.data?.detail?.message ||
          err.message ||
          'Unable to load AWS regions.'
        )
      } finally {
        setLoadingRegions(false)
      }
    }

    loadRegions()
  }, [])

  const toggleRegion = (region) => {
    setSelectedRegions((current) =>
      current.includes(region)
        ? current.filter((item) => item !== region)
        : [...current, region]
    )
  }

  const handleCompare = async () => {
    if (selectedRegions.length === 0) {
      setError('Please select at least one AWS region.')
      return
    }

    try {
      setError('')
      setPricingData(null)
      setLoadingPricing(true)

      const result = await getAwsEc2Pricing({
        instanceTypes: [instanceType],
        regions: selectedRegions,
        operatingSystem,
      })

      setPricingData(result)
    } catch (err) {
      const detail = err.response?.data?.detail

      setError(
        typeof detail === 'string'
          ? detail
          : detail?.message || 'Unable to retrieve AWS pricing.'
      )
    } finally {
      setLoadingPricing(false)
    }
  }

  const formatCurrency = (amount) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 4,
      maximumFractionDigits: 4,
    }).format(amount ?? 0)

  const results = pricingData?.pricing_results || []

  const averageMonthlyCost =
    results.length > 0
      ? results.reduce((sum, item) => sum + item.monthly_cost, 0) /
        results.length
      : 0

  const successfulCount = pricingData?.total_successful || 0

  return (
    <div className="space-y-6">

      {/* Page heading */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Cloud className="text-blue-600" size={25} />
            <h1 className="text-2xl font-bold text-slate-800">
              AWS EC2 Pricing
            </h1>
          </div>

          <p className="mt-2 text-sm text-slate-500">
            Retrieve and compare real AWS EC2 On-Demand pricing across regions.
          </p>
        </div>

        <span className="flex w-fit items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
          <CheckCircle2 size={15} />
          AWS Price List API
        </span>
      </div>

      {/* Configuration */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-slate-800">
            Pricing Configuration
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Select your EC2 configuration and regions.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">

          {/* Instance type */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              EC2 Instance Type
            </label>

            <select
              value={instanceType}
              onChange={(e) => setInstanceType(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              {INSTANCE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          {/* Operating system */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Operating System
            </label>

            <select
              value={operatingSystem}
              onChange={(e) => setOperatingSystem(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="Linux">Linux</option>
              <option value="Windows">Windows</option>
            </select>
          </div>
        </div>

        {/* Region selection */}
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <label className="text-sm font-medium text-slate-700">
              AWS Regions
            </label>

            <span className="text-xs text-slate-500">
              {selectedRegions.length} selected
            </span>
          </div>

          {loadingRegions ? (
            <p className="text-sm text-slate-500">
              Loading AWS regions...
            </p>
          ) : (
            <div className="grid max-h-52 grid-cols-1 gap-2 overflow-y-auto rounded-lg border border-slate-200 p-3 sm:grid-cols-2 lg:grid-cols-3">
              {regions.map((region) => {
                const regionName = region.region_name

                return (
                  <label
                    key={regionName}
                    className="flex cursor-pointer items-center gap-2 rounded-lg p-2 text-sm text-slate-600 hover:bg-blue-50"
                  >
                    <input
                      type="checkbox"
                      checked={selectedRegions.includes(regionName)}
                      onChange={() => toggleRegion(regionName)}
                      className="h-4 w-4 accent-blue-600"
                    />

                    <span>{regionName}</span>
                  </label>
                )
              })}
            </div>
          )}
        </div>

        <button
          onClick={handleCompare}
          disabled={loadingPricing || loadingRegions}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {loadingPricing ? (
            <RefreshCw size={17} className="animate-spin" />
          ) : (
            <Search size={17} />
          )}

          {loadingPricing ? 'Retrieving Prices...' : 'Compare Pricing'}
        </button>
      </section>

      {/* Error message */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {/* Results */}
      {pricingData && (
        <>
          {/* Summary cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">Instance Type</p>
                <Server className="text-blue-600" size={20} />
              </div>
              <h3 className="mt-3 text-xl font-bold text-slate-800">
                {instanceType}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {operatingSystem}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">Successful Regions</p>
                <Cloud className="text-emerald-600" size={20} />
              </div>
              <h3 className="mt-3 text-2xl font-bold text-slate-800">
                {successfulCount}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Out of {pricingData.total_requested} requested
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">Average Monthly Cost</p>
                <DollarSign className="text-amber-600" size={20} />
              </div>
              <h3 className="mt-3 text-2xl font-bold text-slate-800">
                {formatCurrency(averageMonthlyCost)}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Across successful regions
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">vCPU / Memory</p>
                <Cpu className="text-purple-600" size={20} />
              </div>
              <h3 className="mt-3 text-2xl font-bold text-slate-800">
                {results[0]?.vcpu ?? '-'} vCPU
              </h3>
              <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                <HardDrive size={13} />
                {results[0]?.memory_gb ?? '-'} GiB memory
              </p>
            </div>

          </div>

          {/* Pricing table */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 p-5">
              <h2 className="font-semibold text-slate-800">
                Regional Pricing Comparison
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                AWS On-Demand compute prices in USD.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Region</th>
                    <th className="px-5 py-4">Instance</th>
                    <th className="px-5 py-4">Hourly</th>
                    <th className="px-5 py-4">Monthly</th>
                    <th className="px-5 py-4">Annual</th>
                    <th className="px-5 py-4">Specifications</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {results.map((item) => (
                    <tr
                      key={`${item.instance_type}-${item.region}`}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-5 py-4 font-medium text-slate-800">
                        {item.region}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {item.instance_type}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {formatCurrency(item.hourly_cost)}
                      </td>
                      <td className="px-5 py-4 font-semibold text-slate-800">
                        {formatCurrency(item.monthly_cost)}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {formatCurrency(item.annual_cost)}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {item.vcpu} vCPU / {item.memory_gb} GiB
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {results.length === 0 && (
              <p className="p-6 text-center text-sm text-slate-500">
                No pricing results were returned.
              </p>
            )}
          </section>

          {/* Pricing notes */}
          <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
            <p className="font-semibold">Pricing information</p>
            <p className="mt-1">
              Prices are retrieved from the AWS Price List API. Monthly
              estimates use 730 hours. Annual estimates use 12 months.
              Estimates exclude EBS storage, data transfer, taxes,
              discounts and additional charges.
            </p>
          </div>
        </>
      )}
    </div>
  )
}

export default AwsPricing
